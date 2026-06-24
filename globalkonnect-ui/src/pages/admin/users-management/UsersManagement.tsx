import React, { useState, useEffect } from 'react';
import { 
  Users, Search, Filter, UserPlus, MoreVertical, Edit3, 
  Trash2, Ban, CheckCircle2, ShieldAlert, Mail, MapPin,
  Clock, Shield, Lock, FileText, Briefcase, Activity, X,
  ChevronDown, ChevronRight, Download, RefreshCcw, Loader2
} from 'lucide-react';

// Replace with your actual import paths
import { AdminService, type UserRole, type UserStatus } from '../../../api/admin.service'; 
import { notify } from '../../../utils/ui';

// ============================================================================
// TYPES
// ============================================================================

interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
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

// ============================================================================
// MAIN ADMIN COMPONENT
// ============================================================================

export default function UsersManagement() {
  // --- Data States ---
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [metrics, setMetrics] = useState({ total: 0, candidates: 0, employers: 0, suspended: 0 });
  const [loading, setLoading] = useState(false);

  // --- Filter States ---
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  
  // --- Drawer & Modal States ---
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  // --- Form States for New User ---
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserRole, setNewUserRole] = useState<UserRole>('Candidate');

  // ============================================================================
  // DATA FETCHING
  // ============================================================================

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const data = await AdminService.Users.list({
        search: search || undefined,
        role: roleFilter === 'All' ? undefined : roleFilter,
        status: statusFilter === 'All' ? undefined : statusFilter,
      });
      
      // Map Go backend response to frontend camelCase if necessary
      // Assuming your Go JSON tags output camelCase: { id, name, email, ... }
      setUsers(data.users || []);
      setMetrics(data.metrics || { total: 0, candidates: 0, employers: 0, suspended: 0 });
    } catch (err) {
      notify({ type: 'error', title: 'Error', message: 'Failed to load user directory.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchUsers();
    }, 300); // Debounce search
    return () => clearTimeout(timer);
  }, [search, roleFilter, statusFilter]);

  // ============================================================================
  // ACTION HANDLERS
  // ============================================================================

  const handleExportCSV = async () => {
    try {
      await AdminService.Users.exportCSV();
      notify({ type: 'success', title: 'Export Started', message: 'User directory is downloading.' });
    } catch (err) {
      notify({ type: 'error', title: 'Export Failed', message: 'Could not generate CSV export.' });
    }
  };

  const handleCreateUser = async () => {
    if (!newUserName || !newUserEmail) {
      notify({ type: 'error', title: 'Validation Error', message: 'Name and Email are required.' });
      return;
    }
    try {
      await AdminService.Users.create({
        name: newUserName,
        email: newUserEmail,
        role: newUserRole
      });
      notify({ type: 'success', title: 'User Created', message: 'Invitation email sent successfully.' });
      setIsCreating(false);
      setNewUserName('');
      setNewUserEmail('');
      setNewUserRole('Candidate');
      fetchUsers();
    } catch (err: any) {
      notify({ type: 'error', title: 'Creation Failed', message: err.response?.data?.error || 'Could not create user.' });
    }
  };

  const handleBulkAction = async (action: 'suspend' | 'activate' | 'delete') => {
    if (!window.confirm(`Are you sure you want to ${action} ${selectedIds.size} users?`)) return;
    try {
      await AdminService.Users.bulkAction({ ids: Array.from(selectedIds), action });
      notify({ type: 'success', title: 'Bulk Action Complete', message: `Successfully executed: ${action}.` });
      setSelectedIds(new Set());
      fetchUsers();
    } catch (err) {
      notify({ type: 'error', title: 'Action Failed', message: `Could not process bulk ${action}.` });
    }
  };

  const handleToggleSuspend = async (user: AdminUser) => {
    const newStatus = user.status === 'Suspended' ? 'Active' : 'Suspended';
    try {
      await AdminService.Users.setStatus(user.id, newStatus);
      notify({ type: 'success', title: 'Status Updated', message: `User is now ${newStatus}.` });
      setEditingUser(null);
      fetchUsers();
    } catch (err) {
      notify({ type: 'error', title: 'Update Failed', message: 'Could not update user status.' });
    }
  };

  const handleDeleteUser = async (id: string) => {
    if (!window.confirm('WARNING: This will permanently delete the user and all associated data. Proceed?')) return;
    try {
      await AdminService.Users.delete(id);
      notify({ type: 'success', title: 'User Deleted', message: 'User permanently removed from system.' });
      setEditingUser(null);
      fetchUsers();
    } catch (err: any) {
      notify({ type: 'error', title: 'Delete Failed', message: err.response?.data?.error || 'Could not delete user.' });
    }
  };

  const handlePasswordReset = async (id: string) => {
    try {
      await AdminService.Users.sendPasswordReset(id);
      notify({ type: 'success', title: 'Reset Sent', message: 'Password reset link sent to user email.' });
    } catch (err) {
      notify({ type: 'error', title: 'Action Failed', message: 'Could not send reset link.' });
    }
  };

  const handleForceLogout = async (id: string) => {
    try {
      await AdminService.Users.forceLogout(id);
      notify({ type: 'success', title: 'Sessions Revoked', message: 'User has been forcefully logged out globally.' });
    } catch (err) {
      notify({ type: 'error', title: 'Action Failed', message: 'Could not revoke sessions.' });
    }
  };

  // --- Selection logic ---
  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) setSelectedIds(new Set(users.map(u => u.id)));
    else setSelectedIds(new Set());
  };

  const handleSelectOne = (id: string) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setSelectedIds(newSet);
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
    <div className="flex-1 h-[calc(100vh-4rem)] overflow-hidden flex flex-col theme-panel font-sans">
      
      {/* --- HEADER & METRICS --- */}
      <div className="shrink-0 p-6 lg:px-8 border-b theme-border theme-surface relative">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <Users className="w-6 h-6 text-blue-600" /> User Directory
            </h1>
            <p className="text-sm font-bold text-slate-400 mt-1">Manage candidates, employers, and internal staff access.</p>
          </div>
          <div className="flex gap-3">
            <button onClick={handleExportCSV} className="px-4 py-2.5 theme-surface border theme-border text-slate-700 text-sm font-bold rounded-xl shadow-sm hover:theme-panel transition-all flex items-center gap-2">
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
            <div key={i} className="p-4 rounded-2xl border theme-border theme-panel/50 flex justify-between items-center">
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">{m.label}</p>
                <p className="text-2xl font-black text-slate-900 mt-0.5">{loading ? '--' : m.val}</p>
              </div>
              <div className={`p-2.5 rounded-xl ${m.color}`}><m.icon className="w-5 h-5" /></div>
            </div>
          ))}
        </div>
      </div>

      {/* --- TOOLBAR --- */}
      <div className="shrink-0 p-4 lg:px-8 theme-surface border-b theme-border flex flex-col sm:flex-row justify-between gap-4 z-10">
        
        {/* Left: Search & Filter */}
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative w-full max-w-sm group shrink-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 group-focus-within:text-blue-600 transition-colors" />
            <input 
              type="text" placeholder="Search by name, email, or ID..."
              value={search} onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 theme-panel border theme-border rounded-xl text-sm font-semibold outline-none focus:theme-surface focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all"
            />
          </div>
          
          <div className="relative flex items-center theme-panel border theme-border rounded-xl px-3 py-2 shrink-0">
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

          <div className="relative flex items-center theme-panel border theme-border rounded-xl px-3 py-2 shrink-0">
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

        {/* Right: Bulk Actions */}
        {selectedIds.size > 0 && (
          <div className="flex items-center gap-2 animate-in fade-in slide-in-from-right-4 shrink-0">
            <span className="text-xs font-bold text-slate-500 mr-2">{selectedIds.size} selected</span>
            <button onClick={() => handleBulkAction('activate')} className="px-3 py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-bold hover:bg-emerald-100 transition-colors">Activate</button>
            <button onClick={() => handleBulkAction('suspend')} className="px-3 py-1.5 bg-amber-50 text-amber-700 border border-amber-200 rounded-lg text-xs font-bold hover:bg-amber-100 transition-colors">Suspend</button>
            <button onClick={() => handleBulkAction('delete')} className="px-3 py-1.5 bg-red-50 text-red-700 border border-red-200 rounded-lg text-xs font-bold hover:bg-red-100 transition-colors shadow-sm"><Trash2 className="w-3.5 h-3.5 inline-block mr-1" />Delete</button>
          </div>
        )}
      </div>

      {/* --- DATA GRID --- */}
      <div className="flex-1 overflow-auto custom-scrollbar p-6 lg:px-8 relative">
        {loading && (
          <div className="absolute inset-0 bg-white/50 backdrop-blur-[1px] z-20 flex items-center justify-center rounded-3xl">
            <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
          </div>
        )}

        <div className="theme-surface border theme-border rounded-3xl shadow-sm overflow-hidden min-w-[800px]">
          <table className="w-full text-left border-collapse">
            <thead className="theme-panel border-b theme-border">
              <tr>
                <th className="px-4 py-4 w-12 text-center">
                  <input 
                    type="checkbox" 
                    checked={selectedIds.size === users.length && users.length > 0}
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
              {users.length === 0 && !loading ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-slate-400 font-bold text-sm">
                    No users found matching your filters.
                  </td>
                </tr>
              ) : users.map((user) => (
                <tr key={user.id} className="hover:theme-panel/50 transition-colors group">
                  <td className="px-4 py-4 text-center">
                    <input 
                      type="checkbox" 
                      checked={selectedIds.has(user.id)}
                      onChange={() => handleSelectOne(user.id)}
                      className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer" 
                    />
                  </td>
                  
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-linear-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold shadow-sm shrink-0">
                        {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                      </div>
                      <div className="flex flex-col">
                        <button 
                          onClick={() => setEditingUser(user)}
                          className="text-sm font-extrabold text-slate-900 hover:text-blue-600 text-left truncate max-w-[200px] leading-tight transition-colors"
                        >
                          {user.name || 'Unnamed User'}
                        </button>
                        <span className="text-xs font-semibold text-slate-500 mt-0.5 max-w-[200px] truncate">{user.email}</span>
                      </div>
                    </div>
                  </td>

                  <td className="px-4 py-4">
                    {renderRoleBadge(user.role)}
                  </td>

                  <td className="px-4 py-4">
                    {renderStatusBadge(user.status)}
                  </td>

                  <td className="px-4 py-4">
                    <div className="flex flex-col gap-1">
                      <span className="text-xs font-bold text-slate-700">{user.joinDate}</span>
                      <span className="text-[10px] font-semibold text-slate-400 flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {user.lastLogin}
                      </span>
                    </div>
                  </td>

                  <td className="px-4 py-4 text-right">
                    <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => setEditingUser(user)} className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="Edit/View Profile">
                        <Edit3 className="w-4 h-4" />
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
          SLIDE-OUT DRAWER (EDIT USER PROFILE)
          ============================================================================ */}
      
      {editingUser && (
        <>
          <div className="fixed inset-0 bg-slate-900/20 backdrop-blur-sm z-40 transition-opacity" onClick={() => setEditingUser(null)}></div>
          <div className="fixed top-0 right-0 h-full w-full max-w-md theme-surface shadow-2xl z-50 flex flex-col animate-in slide-in-from-right-8 duration-300">
            
            {/* Drawer Header (Profile Card) */}
            <div className="p-8 border-b theme-border theme-panel flex flex-col shrink-0 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-48 h-48 bg-linear-to-br from-blue-400 to-indigo-600 opacity-10 blur-3xl rounded-full pointer-events-none"></div>
              
              <div className="flex justify-between items-start z-10 w-full mb-6">
                <div className="w-20 h-20 rounded-full bg-linear-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-black text-3xl shadow-md border-4 border-white">
                  {editingUser.name ? editingUser.name.charAt(0).toUpperCase() : 'U'}
                </div>
                <button onClick={() => setEditingUser(null)} className="p-2 text-slate-400 hover:theme-surface hover:text-slate-900 border border-transparent hover:theme-border rounded-full transition-all theme-surface/50 backdrop-blur-sm">
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              <div className="z-10">
                <div className="flex items-center gap-2 mb-1">
                  <h2 className="text-2xl font-black text-slate-900 leading-tight">{editingUser.name || 'Unnamed User'}</h2>
                  {renderStatusBadge(editingUser.status)}
                </div>
                <p className="text-sm font-bold text-slate-500 flex items-center gap-1.5">
                  <Mail className="w-4 h-4" /> {editingUser.email}
                </p>
                <div className="flex gap-2 mt-3">
                  {renderRoleBadge(editingUser.role)}
                  {editingUser.location && (
                    <span className="px-2.5 py-1 text-[10px] font-bold tracking-wider rounded-md theme-input text-slate-600 flex items-center gap-1">
                      <MapPin className="w-3 h-3" /> {editingUser.location}
                    </span>
                  )}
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
                      <p className="text-2xl font-black text-blue-700">{editingUser.stats?.applications || 0}</p>
                      <p className="text-[10px] font-bold text-blue-500 uppercase tracking-wider mt-1">Applications</p>
                    </div>
                  )}
                  {editingUser.role === 'Employer' && (
                    <div className="bg-purple-50 border border-purple-100 p-4 rounded-2xl text-center">
                      <p className="text-2xl font-black text-purple-700">{editingUser.stats?.jobsPosted || 0}</p>
                      <p className="text-[10px] font-bold text-purple-500 uppercase tracking-wider mt-1">Jobs Posted</p>
                    </div>
                  )}
                  <div className="theme-panel border theme-border p-4 rounded-2xl text-center">
                    <p className="text-2xl font-black text-slate-700">{editingUser.stats?.aiGenerations || 0}</p>
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mt-1">AI Tokens</p>
                  </div>
                </div>
              </div>

              {/* Personal Details Form */}
              <div>
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-wider mb-3 flex justify-between items-center">
                  Account Details
                </h3>
                <div className="space-y-4 theme-panel p-4 rounded-2xl border theme-border">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">System ID</label>
                    <input type="text" defaultValue={editingUser.id} readOnly className="w-full bg-transparent text-sm font-mono text-slate-500 outline-none" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Email Address</label>
                    <input type="email" defaultValue={editingUser.email} readOnly className="w-full bg-transparent text-sm font-semibold text-slate-900 outline-none" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Phone Number</label>
                    <input type="text" defaultValue={editingUser.phone || 'N/A'} readOnly className="w-full bg-transparent text-sm font-semibold text-slate-900 outline-none" />
                  </div>
                </div>
              </div>

              {/* Security Actions */}
              <div>
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-wider mb-3">Security & Access</h3>
                <div className="space-y-2">
                  <button onClick={() => handlePasswordReset(editingUser.id)} className="w-full flex items-center justify-between p-3 rounded-xl border theme-border hover:theme-panel hover:border-slate-300 transition-colors group">
                    <div className="flex items-center gap-2 text-sm font-bold text-slate-700">
                      <RefreshCcw className="w-4 h-4 text-slate-400 group-hover:text-blue-600" /> Send Password Reset
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-300" />
                  </button>
                  <button onClick={() => handleForceLogout(editingUser.id)} className="w-full flex items-center justify-between p-3 rounded-xl border theme-border hover:theme-panel hover:border-slate-300 transition-colors group">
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
                  Suspending this user prevents login. Deleting permanently erases all profile and associated system data.
                </p>
                <div className="flex gap-2">
                  <button onClick={() => handleToggleSuspend(editingUser)} className="flex-1 py-2 theme-surface text-amber-600 border border-amber-200 font-bold text-xs rounded-xl hover:bg-amber-50 transition-colors shadow-sm">
                    {editingUser.status === 'Suspended' ? 'Unsuspend' : 'Suspend Account'}
                  </button>
                  <button onClick={() => handleDeleteUser(editingUser.id)} className="flex-1 py-2 bg-red-600 text-white font-bold text-xs rounded-xl hover:bg-red-700 transition-colors shadow-sm">
                    Delete User
                  </button>
                </div>
              </div>

            </div>
          </div>
        </>
      )}

      {/* ============================================================================
          CREATE USER MODAL
          ============================================================================ */}
      
      {isCreating && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity" onClick={() => setIsCreating(false)}></div>
          <div className="relative theme-surface rounded-3xl shadow-2xl w-full max-w-lg flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between px-6 py-4 border-b theme-border theme-surface">
              <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-blue-600" /> Add New User
              </h2>
              <button onClick={() => setIsCreating(false)} className="p-2 text-slate-400 hover:theme-input rounded-full transition-colors"><X className="w-5 h-5" /></button>
            </div>
            
            <div className="p-6 space-y-4 theme-panel/50">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Full Name</label>
                <input 
                  type="text" 
                  placeholder="e.g. John Doe" 
                  value={newUserName}
                  onChange={(e) => setNewUserName(e.target.value)}
                  className="w-full p-3 theme-surface border theme-border rounded-xl focus:border-blue-500 outline-none text-sm font-semibold shadow-sm" 
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Email Address</label>
                <input 
                  type="email" 
                  placeholder="john@example.com" 
                  value={newUserEmail}
                  onChange={(e) => setNewUserEmail(e.target.value)}
                  className="w-full p-3 theme-surface border theme-border rounded-xl focus:border-blue-500 outline-none text-sm font-semibold shadow-sm" 
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Assign Role</label>
                <select 
                  value={newUserRole}
                  onChange={(e) => setNewUserRole(e.target.value as UserRole)}
                  className="w-full p-3 theme-surface border theme-border rounded-xl focus:border-blue-500 outline-none text-sm font-semibold shadow-sm cursor-pointer"
                >
                  <option value="Candidate">Candidate</option>
                  <option value="Employer">Employer</option>
                  <option value="Admin">Admin</option>
                </select>
              </div>
              <div className="bg-blue-50 border border-blue-100 p-4 rounded-xl mt-2 flex items-start gap-3">
                <Mail className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                <p className="text-xs font-medium text-blue-800 leading-relaxed">
                  An email invitation will be sent automatically with a secure link to set their initial password.
                </p>
              </div>
            </div>

            <div className="p-5 border-t theme-border theme-surface flex justify-end gap-3">
              <button onClick={() => setIsCreating(false)} className="px-6 py-2.5 text-sm font-bold text-slate-600 hover:theme-input rounded-xl transition-colors">Cancel</button>
              <button onClick={handleCreateUser} className="px-8 py-2.5 bg-blue-600 text-white text-sm font-bold rounded-xl shadow-md hover:bg-blue-700 transition-all flex items-center gap-2">
                Send Invite
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}