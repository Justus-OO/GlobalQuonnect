import { useState } from 'react';
import { Bell, Search, ChevronDown, Briefcase, BrainCircuit, LayoutDashboard } from 'lucide-react';
import NotificationModal from './NotificationModal';

export default function Header() {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <>
      <header className="bg-white/80 backdrop-blur-md border-b border-slate-100 h-16 flex items-center justify-between px-6 sticky top-0 z-20 transition-all">
        {/* Brand Logo */}
        <div className="font-bold text-xl tracking-tight text-slate-900 flex items-center gap-1.5">
          <div className="w-6 h-6 bg-blue-600 rounded-lg shadow-blue-200 shadow-lg"></div>
          GlobalKonnect
        </div>

        {/* Navigation & Actions */}
        <div className="flex items-center space-x-6">
          
          {/* Job/AI Dashboard Shortcuts - Highlighting your professional focus */}
          <nav className="hidden md:flex items-center space-x-4">
            <a href="/app/dashboard" className="text-sm font-medium text-slate-600 hover:text-blue-600 flex items-center gap-1.5 transition">
              <LayoutDashboard className="w-4 h-4" /> Dashboard
            </a>
            <a href="/applications" className="text-sm font-medium text-slate-600 hover:text-blue-600 flex items-center gap-1.5 transition">
              <Briefcase className="w-4 h-4" /> Jobs
            </a>
            <a href="/ai-training" className="text-sm font-medium text-slate-600 hover:text-blue-600 flex items-center gap-1.5 transition">
              <BrainCircuit className="w-4 h-4" /> AI Tasks
            </a>
          </nav>

          {/* Quick Search */}
          <button className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 rounded-full text-slate-500 text-sm transition-all w-32">
            <Search className="w-4 h-4" />
            <span>Search...</span>
          </button>

          {/* Notifications */}
          <button 
            onClick={() => setIsModalOpen(true)}
            className="relative text-slate-500 hover:text-blue-600 transition-colors"
          >
            <Bell className="w-5 h-5" />
            {!isModalOpen && (
              <span className="absolute -top-0.5 -right-0.5 block h-2 w-2 rounded-full bg-blue-500 ring-2 ring-white"></span>
            )}
          </button>

          {/* Profile User Area */}
          <div className="flex items-center space-x-2 cursor-pointer pl-3 border-l border-slate-200">
            <div className="h-8 w-8 bg-linear-to-tr from-blue-500 to-blue-400 rounded-full flex items-center justify-center text-white font-bold text-xs shadow-sm">
              JO
            </div>
            <ChevronDown className="w-4 h-4 text-slate-400" />
          </div>
        </div>
      </header>

      {/* Notification Modal */}
      <NotificationModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </>
  );
}