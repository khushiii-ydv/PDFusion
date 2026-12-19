import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { FileText, Menu, X, LayoutDashboard, History, LogIn, UserPlus, LogOut, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

function Navbar({ onToggleSidebar, showSidebarToggle = false }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setMobileMenuOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `text-sm font-medium px-3 py-2 rounded-lg transition-colors ${
      isActive
        ? 'bg-pale-sage text-forest font-semibold'
        : 'text-slate-700 hover:bg-pale-sage/60 hover:text-forest'
    }`;

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-sage/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          {showSidebarToggle && (
            <button
              type="button"
              onClick={onToggleSidebar}
              aria-label="Toggle tools sidebar"
              className="lg:hidden p-2 rounded-lg text-forest hover:bg-pale-sage transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>
          )}

          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-forest flex items-center justify-center text-cream shadow-sm group-hover:bg-forest/90 transition-colors">
              <FileText className="w-5 h-5" />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-xl font-bold tracking-tight text-forest">PDFusion</span>
              <span className="hidden sm:inline-block text-[11px] font-semibold px-2 py-0.5 rounded-full bg-gold/25 text-forest">
                Toolkit
              </span>
            </div>
          </Link>
        </div>

        <nav className="hidden md:flex items-center gap-1">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/dashboard" className={navLinkClass}>
            <span className="inline-flex items-center gap-1.5">
              <LayoutDashboard className="w-4 h-4" />
              Dashboard
            </span>
          </NavLink>
          <NavLink to="/history" className={navLinkClass}>
            <span className="inline-flex items-center gap-1.5">
              <History className="w-4 h-4" />
              History
            </span>
          </NavLink>
        </nav>

        <div className="hidden md:flex items-center gap-2.5">
          {isAuthenticated ? (
            <>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-pale-sage text-forest text-xs font-semibold">
                <User className="w-3.5 h-3.5" />
                {user.name}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 text-sm font-medium px-3.5 py-2 rounded-lg border border-sage/30 text-slate-700 hover:bg-pale-sage hover:text-forest transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 text-sm font-medium px-3.5 py-2 rounded-lg text-forest hover:bg-pale-sage transition-colors"
              >
                <LogIn className="w-4 h-4" />
                Sign In
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-1.5 text-sm font-semibold px-4 py-2 rounded-lg bg-forest text-white hover:bg-forest/90 transition-colors shadow-sm"
              >
                <UserPlus className="w-4 h-4" />
                Get Started
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          className="md:hidden p-2 rounded-lg text-forest hover:bg-pale-sage transition-colors"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden border-t border-sage/20 bg-white px-4 py-3 space-y-2">
          <NavLink
            to="/"
            end
            onClick={() => setMobileMenuOpen(false)}
            className={({ isActive }) =>
              `block px-3 py-2 rounded-lg text-sm font-medium ${
                isActive ? 'bg-pale-sage text-forest font-semibold' : 'text-slate-700'
              }`
            }
          >
            Home
          </NavLink>
          <NavLink
            to="/dashboard"
            onClick={() => setMobileMenuOpen(false)}
            className={({ isActive }) =>
              `block px-3 py-2 rounded-lg text-sm font-medium ${
                isActive ? 'bg-pale-sage text-forest font-semibold' : 'text-slate-700'
              }`
            }
          >
            Dashboard
          </NavLink>
          <NavLink
            to="/history"
            onClick={() => setMobileMenuOpen(false)}
            className={({ isActive }) =>
              `block px-3 py-2 rounded-lg text-sm font-medium ${
                isActive ? 'bg-pale-sage text-forest font-semibold' : 'text-slate-700'
              }`
            }
          >
            History
          </NavLink>
          <div className="pt-2 border-t border-sage/15 flex items-center gap-2">
            {isAuthenticated ? (
              <button
                type="button"
                onClick={handleLogout}
                className="w-full text-center text-sm font-semibold px-3 py-2 rounded-lg border border-sage/30 text-forest hover:bg-pale-sage"
              >
                Logout ({user.name})
              </button>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 text-center text-sm font-medium px-3 py-2 rounded-lg border border-sage/30 text-forest hover:bg-pale-sage"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 text-center text-sm font-semibold px-3 py-2 rounded-lg bg-forest text-white hover:bg-forest/90"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

export default Navbar;
