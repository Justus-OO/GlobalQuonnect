import { NavLink } from 'react-router-dom';
import { LayoutDashboard, UserCircle, Search, MessageSquare, Briefcase } from 'lucide-react';
import clsx from 'clsx'; // Utility for merging classes cleanly

// Create an array of our navigation items so it's easy to manage
const navItems = [
  { name: 'Dashboard', path: '/app/dashboard', icon: LayoutDashboard },
  { name: 'My Profile', path: '/app/profile', icon: UserCircle },
  { name: 'Search Jobs', path: '/app/search', icon: Search },
  { name: 'Messages', path: '/app/chat', icon: MessageSquare },
];

export default function Sidebar() {
  return (
    <aside className="w-64 bg-white border-r border-gray-200 hidden md:flex flex-col h-[calc(100vh-4rem)] sticky top-16 shadow-sm">
      <nav className="flex-1 px-4 py-6 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.name}
              to={item.path}
              className={({ isActive }) =>
                clsx(
                  'flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-xl transition-all duration-200',
                  isActive 
                    ? 'bg-blue-50 text-blue-700 shadow-sm' 
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                )
              }
            >
              <Icon className="w-5 h-5" />
              {item.name}
            </NavLink>
          );
        })}
      </nav>
      
      {/* Bottom section for extra actions */}
      <div className="p-4 border-t border-gray-100">
        <div className="bg-gray-50 rounded-xl p-4 text-center">
          <Briefcase className="w-6 h-6 text-blue-600 mx-auto mb-2" />
          <p className="text-xs text-gray-500 font-medium">Ready to hire?</p>
          <button className="mt-2 w-full text-xs font-semibold text-white bg-slate-900 rounded-lg py-2 hover:bg-slate-800 transition">
            Post a Job
          </button>
        </div>
      </div>
    </aside>
  );
}