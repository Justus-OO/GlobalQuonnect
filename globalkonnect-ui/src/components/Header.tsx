import { Bell, Search } from 'lucide-react';

export default function Header() {
  return (
    <header className="bg-white border-b border-slate-200 h-16 flex items-center justify-between px-6 sticky top-0 z-20">
      
      {/* Brand Logo */}
      <div className="font-extrabold text-xl tracking-tight text-slate-900">
        Global<span className="text-blue-600">Konnect</span>
      </div>

      {/* Right Side Actions */}
      <div className="flex items-center space-x-5">
        
        {/* Quick Search */}
        <button className="text-slate-400 hover:text-slate-700 transition-colors">
          <Search className="w-5 h-5" />
        </button>

        {/* Notifications (with an active indicator badge) */}
        <button className="relative text-slate-400 hover:text-slate-700 transition-colors">
          <Bell className="w-5 h-5" />
          <span className="absolute -top-1 -right-1 block h-2.5 w-2.5 rounded-full bg-blue-600 ring-2 ring-white"></span>
        </button>

        {/* Profile User Area */}
        <div className="flex items-center space-x-3 cursor-pointer pl-5 border-l border-slate-200 hover:opacity-80 transition-opacity">
          <div className="h-9 w-9 bg-slate-900 rounded-full flex items-center justify-center text-white font-bold text-sm shadow-sm">
            J
          </div>
          <div className="hidden md:block text-sm">
            <p className="font-semibold text-slate-900 leading-none">Justus O.</p>
            <p className="text-slate-500 text-xs mt-1">Admin Account</p>
          </div>
        </div>

      </div>
    </header>
  );
}