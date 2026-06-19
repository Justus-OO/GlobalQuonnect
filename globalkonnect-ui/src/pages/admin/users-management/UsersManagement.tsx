import React, { useState, useMemo } from 'react';
import { notify } from '../../../utils/ui';
import { 
  Users, Search, Filter, UserPlus, MoreVertical, Edit3, 
  Trash2, Ban, CheckCircle2, ShieldAlert, Mail, MapPin,
  Clock, Shield, Lock, FileText, Briefcase, Activity, X,
  ChevronDown, ChevronRight, Download, RefreshCcw
} from 'lucide-react';

// ============================================================================
// 1. TYPES & MOCK DATA
// ============================================================================

interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: 'Candidate' | 'Employer' | 'Admin';
  status: 'Active' | 'Pending' | 'Suspended';
  location: string;
  joinDate: string;
  lastLogin: string;
  phone: string;
  stats: {
    applications?: number;
    jobsPosted?: number;
    aiGenerations: number;
  };
}

const MOCK_USERS: AdminUser[] = [
  {
    id: 'USR-8021', name: 'Justus Onyiego', email: 'justus.dev@gmail.com', role: 'Candidate',
    status: 'Active', location: 'Nairobi, KE', joinDate: '2026-01-15', lastLogin: '2 mins ago', phone: '+254 712 345 678',
    stats: { applications: 14, aiGenerations: 32 }
  },
  {
    id: 'USR-8022', name: 'Sarah Jenkins', email: 's.jenkins@fintechdynamics.com', role: 'Employer',
    status: 'Active', location: 'London, UK', joinDate: '2025-11-04', lastLogin: '1 hour ago', phone: '+44 7700 900077',
    stats: { jobsPosted: 5, aiGenerations: 12 }
  },
  {
    id: 'USR-8023', name: 'Michael Chen', email: 'mchen.engineer@outlook.com', role: 'Candidate',
    status: 'Pending', location: 'Toronto, CA', joinDate: '2026-06-16', lastLogin: 'Never', phone: '+1 416 555 0198',
    stats: { applications: 0, aiGenerations: 0 }
  },
  {
    id: 'USR-8024', name: 'Elena Rodriguez', email: 'elena.hr@neural.sys', role: 'Employer',
    status: 'Suspended', location: 'San Francisco, CA', joinDate: '2026-02-28', lastLogin: '3 weeks ago', phone: '+1 415 555 0132',
    stats: { jobsPosted: 1, aiGenerations: 2 }
  },
  {
    id: 'USR-8025', name: 'David Kim', email: 'dkim.admin@globalkonnect.com', role: 'Admin',
    status: 'Active', location: 'Seoul, KR', joinDate: '2024-08-10', lastLogin: 'Just now', phone: '+82 10 1234 5678',
    stats: { aiGenerations: 450 }
  },
  {
    id: 'USR-8026', name: 'Aisha Patel', email: 'aisha.devops@protonmail.com', role: 'Candidate',
    status: 'Active', location: 'Berlin, DE', joinDate: '2026-05-20', lastLogin: 'Yesterday', phone: '+49 151 2345 6789',
    stats: { applications: 3, aiGenerations: 8 }
  }
];

// ============================================================================
// 2. MAIN ADMIN COMPONENT
// ============================================================================

export default function UsersManagement() {
  const [users, setUsers] = useState<AdminUser[]>(MOCK_USERS);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  
  // Drawer & Modal States
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  // --- Derived State & Metrics ---
  const filteredUsers = useMemo(() => {
    return users.filter(user => {
      const matchesSearch = user.name.toLowerCase().includes(search.toLowerCase()) || 
                            user.email.toLowerCase().includes(search.toLowerCase()) ||
                            user.id.toLowerCase().includes(search.toLowerCase());
      const matchesRole = roleFilter === 'All' || user.role === roleFilter;
      const matchesStatus = statusFilter === 'All' || user.status === statusFilter;
      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [users, search, roleFilter, statusFilter]);

  const metrics = useMemo(() => ({
    total: users.length,
    candidates: users.filter(u => u.role === 'Candidate').length,
    employers: users.filter(u => u.role === 'Employer').length,
    suspended: users.filter(u => u.status === 'Suspended').length
  }), [users]);

  // --- Handlers ---
  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(new Set(filteredUsers.map(u => u.id)));
    } else {
      setSelectedIds(new Set());
    }
  };

  const handleSelectOne = (id: string) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setSelectedIds(newSet);
  };

  const handleBulkAction = (action: string) => {
    notify({ type: 'success', title: 'Bulk action', message: `Bulk ${action} executed for ${selectedIds.size} users.` });
    setSelectedIds(new Set());
  };

  // ============================================================================
  // RENDER HELPERS
  // ============================================================================

  const renderStatusBadge = (status: AdminUser['status']) => {
    const styles = {
      Active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      Pending: 'bg-amber-50 text-amber-700 border-amber-200',
      Suspended: 'bg-red-50 text-red-700 border-red-200'
    };
    return (
      <span className={`px-2.5 py-1 text-[10px] font-black uppercase tracking-wider rounded-lg border flex items-center gap-1 w-max ${styles[status]}`}>
        {status === 'Active' && <CheckCircle2 className="w-3 h-3" />}
        {status === 'Pending' && <Clock className="w-3 h-3" />}
        {status === 'Suspended' && <Ban className="w-3 h-3" />}
        {status}
      </span>
    );
  };

  const renderRoleBadge = (role: AdminUser['role']) => {
    const styles = {
      Candidate: 'bg-blue-50 text-blue-700 border-blue-200',
      Employer: 'bg-purple-50 text-purple-700 border-purple-200',
      Admin: 'bg-slate-800 text-white border-slate-900'
    };
    return (
      <span className={`px-2.5 py-1 text-[10px] font-bold tracking-wider rounded-md border ${styles[role]}`}>
        {role}
      </span>
    );
  };

  return (
    <div className="flex-1 h-[calc(100vh-4rem)] overflow-hidden flex flex-col bg-slate-50 font-sans">
      
      {/* --- HEADER & METRICS --- */}
      <div className="shrink-0 p-6 lg:px-8 border-b border-slate-200 bg-white">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <Users className="w-6 h-6 text-blue-600" /> User Directory
            </h1>
            <p className="text-sm font-bold text-slate-400 mt-1">Manage candidates, employers, and internal staff access.</p>
          </div>
          <div className="flex gap-3">
            <button className="px-4 py-2.5 bg-white border border-slate-200 text-slate-700 text-sm font-bold rounded-xl shadow-sm hover:bg-slate-50 transition-all flex items-center gap-2">
              <Download className="w-4 h-4" /> Export CSV
            </button>
            <button 
              onClick={() => setIsCreating(true)}
              className="px-5 py-2.5 bg-slate-900 text-white text-sm font-bold rounded-xl shadow-md hover:bg-slate-800 transition-all flex items-center gap-2 active:scale-95"
            >
              <UserPlus className="w-4 h-4" /> Add User
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Total Users', val: metrics.total, icon: Users, color: 'text-blue-600 bg-blue-50' },
            { label: 'Candidates', val: metrics.candidates, icon: FileText, color: 'text-indigo-600 bg-indigo-50' },
            { label: 'Employers', val: metrics.employers, icon: Briefcase, color: 'text-purple-600 bg-purple-50' },
            { label: 'Suspended', val: metrics.suspended, icon: Ban, color: 'text-red-600 bg-red-50' },
          ].map((m, i) => (
            <div key={i} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 flex justify-between items-center">
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">{m.label}</p>
                <p className="text-2xl font-black text-slate-900 mt-0.5">{m.val}</p>
              </div>
              <div className={`p-2.5 rounded-xl ${m.color}`}><m.icon className="w-5 h-5" /></div>
            </div>
          ))}
        </div>
      </div>

      {/* --- TOOLBAR --- */}
      <div className="shrink-0 p-4 lg:px-8 bg-white border-b border-slate-200 flex flex-col sm:flex-row justify-between gap-4 z-10">
        
        {/* Left: Search & Filter */}
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative w-full max-w-sm group shrink-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 group-focus-within:text-blue-600 transition-colors" />
            <input 
              type="text" placeholder="Search by name, email, or ID..."
              value={search} onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold outline-none focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all"
            />
          </div>
          
          <div className="relative flex items-center bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 shrink-0">
            <Filter className="w-4 h-4 text-slate-400 mr-2" />
            <select 
              value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}
              className="bg-transparent text-sm font-bold text-slate-700 outline-none cursor-pointer appearance-none pr-4"
            >
              <option value="All">All Roles</option>
              <option value="Candidate">Candidates</option>
              <option value="Employer">Employers</option>
              <option value="Admin">Admins</option>
            </select>
            <ChevronDown className="w-3 h-3 text-slate-400 absolute right-3 pointer-events-none" />
          </div>

          <div className="relative flex items-center bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 shrink-0">
            <select 
              value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-transparent text-sm font-bold text-slate-700 outline-none cursor-pointer appearance-none pr-4"
            >
              <option value="All">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Pending">Pending</option>
              <option value="Suspended">Suspended</option>
            </select>
            <ChevronDown className="w-3 h-3 text-slate-400 absolute right-3 pointer-events-none" />
          </div>
        </div>

        {/* Right: Bulk Actions (Conditional) */}
        {selectedIds.size > 0 && (
          <div className="flex items-center gap-2 animate-in fade-in slide-in-from-right-4 shrink-0">
            <span className="text-xs font-bold text-slate-500 mr-2">{selectedIds.size} selected</span>
            <button onClick={() => handleBulkAction('Suspend')} className="px-3 py-1.5 bg-amber-50 text-amber-700 border border-amber-200 rounded-lg text-xs font-bold hover:bg-amber-100 transition-colors">Suspend</button>
            <button onClick={() => handleBulkAction('Delete')} className="px-3 py-1.5 bg-red-50 text-red-700 border border-red-200 rounded-lg text-xs font-bold hover:bg-red-100 transition-colors shadow-sm"><Trash2 className="w-3.5 h-3.5 inline-block mr-1" />Delete</button>
          </div>
        )}
      </div>

      {/* --- DATA GRID --- */}
      <div className="flex-1 overflow-auto custom-scrollbar p-6 lg:px-8">
        <div className="bg-white border border-slate-200 rounded-3xl shadow-sm overflow-hidden min-w-[800px]">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-4 py-4 w-12 text-center">
                  <input 
                    type="checkbox" 
                    checked={selectedIds.size === filteredUsers.length && filteredUsers.length > 0}
                    onChange={handleSelectAll}
                    className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer" 
                  />
                </th>
                <th className="px-4 py-4 text-xs font-black text-slate-400 uppercase tracking-wider">User Identity</th>
                <th className="px-4 py-4 text-xs font-black text-slate-400 uppercase tracking-wider">Role</th>
                <th className="px-4 py-4 text-xs font-black text-slate-400 uppercase tracking-wider">Status</th>
                <th className="px-4 py-4 text-xs font-black text-slate-400 uppercase tracking-wider">Joined / Last Login</th>
                <th className="px-4 py-4 text-xs font-black text-slate-400 uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-slate-400 font-bold text-sm">
                    No users found matching your filters.
                  </td>
                </tr>
              ) : filteredUsers.map((user) => (
                <tr key={user.id} className="hover:bg-slate-50/50 transition-colors group">
                  <td className="px-4 py-4 text-center">
                    <input 
                      type="checkbox" 
                      checked={selectedIds.has(user.id)}
                      onChange={() => handleSelectOne(user.id)}
                      className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer" 
                    />
                  </td>
                  
                  {/* User Identity */}
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold shadow-sm shrink-0">
                        {user.name.charAt(0)}
                      </div>
                      <div className="flex flex-col">
                        <button 
                          onClick={() => setEditingUser(user)}
                          className="text-sm font-extrabold text-slate-900 hover:text-blue-600 text-left truncate leading-tight transition-colors"
                        >
                          {user.name}
                        </button>
                        <span className="text-xs font-semibold text-slate-500 mt-0.5">{user.email}</span>
                      </div>
                    </div>
                  </td>

                  {/* Role */}
                  <td className="px-4 py-4">
                    {renderRoleBadge(user.role)}
                  </td>

                  {/* Status */}
                  <td className="px-4 py-4">
                    {renderStatusBadge(user.status)}
                  </td>

                  {/* Dates */}
                  <td className="px-4 py-4">
                    <div className="flex flex-col gap-1">
                      <span className="text-xs font-bold text-slate-700">{user.joinDate}</span>
                      <span className="text-[10px] font-semibold text-slate-400 flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {user.lastLogin}
                      </span>
                    </div>
                  </td>

                  {/* Actions */}
                  <td className="px-4 py-4 text-right">
                    <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => setEditingUser(user)} className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="Edit/View Profile">
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors" title="Suspend User">
                        <Ban className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ============================================================================
          3. SLIDE-OUT DRAWER (EDIT USER PROFILE)
          ============================================================================ */}
      
      {editingUser && (
        <>
          <div className="fixed inset-0 bg-slate-900/20 backdrop-blur-sm z-40 transition-opacity" onClick={() => setEditingUser(null)}></div>
          <div className="fixed top-0 right-0 h-full w-full max-w-md bg-white shadow-2xl z-50 flex flex-col animate-in slide-in-from-right-8 duration-300">
            
            {/* Drawer Header (Profile Card) */}
            <div className="p-8 border-b border-slate-100 bg-slate-50 flex flex-col shrink-0 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-48 h-48 bg-gradient-to-br from-blue-400 to-indigo-600 opacity-10 blur-3xl rounded-full pointer-events-none"></div>
              
              <div className="flex justify-between items-start z-10 w-full mb-6">
                <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-black text-3xl shadow-md border-4 border-white">
                  {editingUser.name.charAt(0)}
                </div>
                <button onClick={() => setEditingUser(null)} className="p-2 text-slate-400 hover:bg-white hover:text-slate-900 border border-transparent hover:border-slate-200 rounded-full transition-all bg-white/50 backdrop-blur-sm">
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              <div className="z-10">
                <div className="flex items-center gap-2 mb-1">
                  <h2 className="text-2xl font-black text-slate-900 leading-tight">{editingUser.name}</h2>
                  {renderStatusBadge(editingUser.status)}
                </div>
                <p className="text-sm font-bold text-slate-500 flex items-center gap-1.5">
                  <Mail className="w-4 h-4" /> {editingUser.email}
                </p>
                <div className="flex gap-2 mt-3">
                  {renderRoleBadge(editingUser.role)}
                  <span className="px-2.5 py-1 text-[10px] font-bold tracking-wider rounded-md bg-slate-100 text-slate-600 flex items-center gap-1">
                    <MapPin className="w-3 h-3" /> {editingUser.location}
                  </span>
                </div>
              </div>
            </div>

            {/* Drawer Content */}
            <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-8">
              
              {/* Stats Overview */}
              <div>
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-wider mb-3">Platform Activity</h3>
                <div className="grid grid-cols-2 gap-3">
                  {editingUser.role === 'Candidate' && (
                    <div className="bg-blue-50 border border-blue-100 p-4 rounded-2xl text-center">
                      <p className="text-2xl font-black text-blue-700">{editingUser.stats.applications}</p>
                      <p className="text-[10px] font-bold text-blue-500 uppercase tracking-wider mt-1">Applications</p>
                    </div>
                  )}
                  {editingUser.role === 'Employer' && (
                    <div className="bg-purple-50 border border-purple-100 p-4 rounded-2xl text-center">
                      <p className="text-2xl font-black text-purple-700">{editingUser.stats.jobsPosted}</p>
                      <p className="text-[10px] font-bold text-purple-500 uppercase tracking-wider mt-1">Jobs Posted</p>
                    </div>
                  )}
                  <div className="bg-slate-50 border border-slate-200 p-4 rounded-2xl text-center">
                    <p className="text-2xl font-black text-slate-700">{editingUser.stats.aiGenerations}</p>
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mt-1">AI Tokens</p>
                  </div>
                </div>
              </div>

              {/* Personal Details Form */}
              <div>
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-wider mb-3 flex justify-between items-center">
                  Account Details
                  <button className="text-blue-600 hover:text-blue-700 normal-case tracking-normal">Edit</button>
                </h3>
                <div className="space-y-4 bg-slate-50 p-4 rounded-2xl border border-slate-100">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Full Name</label>
                    <input type="text" defaultValue={editingUser.name} readOnly className="w-full bg-transparent text-sm font-semibold text-slate-900 outline-none" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Email Address</label>
                    <input type="email" defaultValue={editingUser.email} readOnly className="w-full bg-transparent text-sm font-semibold text-slate-900 outline-none" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Phone Number</label>
                    <input type="text" defaultValue={editingUser.phone} readOnly className="w-full bg-transparent text-sm font-semibold text-slate-900 outline-none" />
                  </div>
                </div>
              </div>

              {/* Security Actions */}
              <div>
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-wider mb-3">Security</h3>
                <div className="space-y-2">
                  <button className="w-full flex items-center justify-between p-3 rounded-xl border border-slate-200 hover:bg-slate-50 hover:border-slate-300 transition-colors group">
                    <div className="flex items-center gap-2 text-sm font-bold text-slate-700">
                      <RefreshCcw className="w-4 h-4 text-slate-400 group-hover:text-blue-600" /> Send Password Reset
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-300" />
                  </button>
                  <button className="w-full flex items-center justify-between p-3 rounded-xl border border-slate-200 hover:bg-slate-50 hover:border-slate-300 transition-colors group">
                    <div className="flex items-center gap-2 text-sm font-bold text-slate-700">
                      <Lock className="w-4 h-4 text-slate-400 group-hover:text-blue-600" /> Force Logout (Revoke Sessions)
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-300" />
                  </button>
                </div>
              </div>

              {/* Danger Zone */}
              <div className="bg-red-50 border border-red-100 rounded-2xl p-5">
                <h4 className="text-sm font-black text-red-900 flex items-center gap-2 mb-2"><ShieldAlert className="w-4 h-4" /> Danger Zone</h4>
                <p className="text-xs font-medium text-red-700 mb-4 leading-relaxed">
                  Suspending this user will prevent them from logging in, but their data remains intact. Deleting will permanently erase all profile data.
                </p>
                <div className="flex gap-2">
                  <button className="flex-1 py-2 bg-white text-amber-600 border border-amber-200 font-bold text-xs rounded-xl hover:bg-amber-50 transition-colors shadow-sm">
                    {editingUser.status === 'Suspended' ? 'Unsuspend' : 'Suspend Account'}
                  </button>
                  <button className="flex-1 py-2 bg-red-600 text-white font-bold text-xs rounded-xl hover:bg-red-700 transition-colors shadow-sm">
                    Delete User
                  </button>
                </div>
              </div>

            </div>
          </div>
        </>
      )}

      {/* ============================================================================
          4. CREATE USER MODAL
          ============================================================================ */}
      
      {isCreating && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity" onClick={() => setIsCreating(false)}></div>
          <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-lg flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-white">
              <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-blue-600" /> Add New User
              </h2>
              <button onClick={() => setIsCreating(false)} className="p-2 text-slate-400 hover:bg-slate-100 rounded-full transition-colors"><X className="w-5 h-5" /></button>
            </div>
            
            <div className="p-6 space-y-4 bg-slate-50/50">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Full Name</label>
                <input type="text" placeholder="e.g. John Doe" className="w-full p-3 bg-white border border-slate-200 rounded-xl focus:border-blue-500 outline-none text-sm font-semibold shadow-sm" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Email Address</label>
                <input type="email" placeholder="john@example.com" className="w-full p-3 bg-white border border-slate-200 rounded-xl focus:border-blue-500 outline-none text-sm font-semibold shadow-sm" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Assign Role</label>
                <select className="w-full p-3 bg-white border border-slate-200 rounded-xl focus:border-blue-500 outline-none text-sm font-semibold shadow-sm cursor-pointer appearance-none">
                  <option>Candidate</option>
                  <option>Employer</option>
                  <option>Admin</option>
                </select>
              </div>
              <div className="bg-blue-50 border border-blue-100 p-4 rounded-xl mt-2 flex items-start gap-3">
                <Mail className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                <p className="text-xs font-medium text-blue-800 leading-relaxed">
                  An email invitation will be sent automatically with a secure link to set their initial password.
                </p>
              </div>
            </div>

            <div className="p-5 border-t border-slate-100 bg-white flex justify-end gap-3">
              <button onClick={() => setIsCreating(false)} className="px-6 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors">Cancel</button>
              <button className="px-8 py-2.5 bg-blue-600 text-white text-sm font-bold rounded-xl shadow-md hover:bg-blue-700 transition-all flex items-center gap-2">Send Invite</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}