import { Link, NavLink } from 'react-router-dom';

const navItems = [
  { to: '/', label: 'Home' },
  { to: '/about', label: 'About' },
  { to: '/pricing', label: 'Pricing' },
  { to: '/contact', label: 'Contact' },
];

interface PublicPageHeaderProps {
  isAuthenticated?: boolean;
  onDashboardClick?: () => void;
  onSignInClick?: () => void;
  onRegisterClick?: () => void;
}

export default function PublicPageHeader({
  isAuthenticated = false,
  onDashboardClick,
  onSignInClick,
  onRegisterClick,
}: PublicPageHeaderProps) {
  return (
    <header className="fixed top-0 w-full z-50 bg-white/80 backdrop-blur-xl border-b border-slate-200">
      <div className="w-full px-6 md:px-12 h-20 flex justify-between items-center gap-4">
        <Link to="/" className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-xl flex items-center justify-center text-white font-black text-lg shadow-lg shadow-blue-600/20">
            G
          </div>
          <span className="font-black text-2xl tracking-tight text-slate-900">GlobalQuonnect</span>
        </Link>

        <nav className="hidden md:flex items-center gap-6">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `text-sm font-semibold uppercase tracking-widest transition-colors ${
                  isActive ? 'text-blue-600' : 'text-slate-500 hover:text-blue-600'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          {isAuthenticated ? (
            <button
              onClick={onDashboardClick}
              className="text-sm font-semibold text-blue-600 hover:text-blue-800 transition-colors"
            >
              Go to Dashboard
            </button>
          ) : (
            <>
              <button
                onClick={onSignInClick}
                className="text-sm font-semibold text-slate-600 hover:text-blue-600 transition-colors"
              >
                Sign In
              </button>
              <button
                onClick={onRegisterClick}
                className="px-4 py-2 rounded-full bg-slate-900 text-white text-sm font-semibold hover:bg-slate-700 transition-colors"
              >
                Post Job
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
