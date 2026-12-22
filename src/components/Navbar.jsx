import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  LogOut,
  Menu,
  Shield,
  UserCheck,
  Wrench,
  X,
  CalendarCheck,
} from 'lucide-react';
import { getHomePathForRole, useAuth } from '../context/AuthContext';

const ROLE_META = {
  customer: {
    label: 'Customer',
    badgeClass: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
    links: [
      { to: '/dashboard', label: 'Book Mechanic', icon: LayoutDashboard },
      { to: '/my-bookings', label: 'My Bookings', icon: CalendarCheck },
    ],
  },
  mechanic: {
    label: 'Mechanic',
    badgeClass: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
    links: [{ to: '/mechanic', label: 'Job Queue', icon: Wrench }],
  },
  admin: {
    label: 'Admin',
    badgeClass: 'border-violet-500/30 bg-violet-500/10 text-violet-300',
    links: [{ to: '/admin', label: 'Admin Console', icon: Shield }],
  },
};

export default function Navbar() {
  const { user, profile, role, signOut } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const roleConfig = ROLE_META[role] || ROLE_META.customer;
  const displayName =
    profile?.full_name?.trim() ||
    user?.user_metadata?.full_name ||
    user?.email ||
    'User';

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      await signOut();
      setMobileOpen(false);
      navigate('/', { replace: true });
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link
          to={user ? getHomePathForRole(role) : '/'}
          className="flex items-center gap-2.5 text-white transition hover:opacity-90"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500 text-slate-950 shadow-sm shadow-amber-500/25">
            <Wrench className="h-5 w-5" />
          </span>
          <div className="leading-tight">
            <span className="block text-base font-bold tracking-tight">
              Online Mechanic
            </span>
            <span className="block text-[11px] font-medium text-slate-400">
              Hyderabad · 2W &amp; 4W
            </span>
          </div>
        </Link>

        {/* Desktop navigation */}
        <nav className="hidden items-center gap-6 md:flex">
          {user ? (
            <>
              <div className="flex items-center gap-2">
                {roleConfig.links.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      className={({ isActive }) =>
                        `inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                          isActive
                            ? 'bg-slate-800 text-white'
                            : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                        }`
                      }
                    >
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </NavLink>
                  );
                })}
              </div>

              <div className="h-5 w-px bg-slate-800" />

              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <UserCheck className="h-4 w-4 text-slate-400" />
                  <span className="max-w-[160px] truncate text-sm font-medium text-slate-200">
                    {displayName}
                  </span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${roleConfig.badgeClass}`}
                  >
                    {roleConfig.label}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={signingOut}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm font-medium text-slate-200 transition hover:border-rose-500/50 hover:bg-rose-500/10 hover:text-rose-300 disabled:opacity-50"
                >
                  <LogOut className="h-4 w-4" />
                  {signingOut ? 'Signing out...' : 'Logout'}
                </button>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2.5">
              <Link
                to="/login/customer"
                className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-300 transition hover:bg-slate-900 hover:text-white"
              >
                Customer Login
              </Link>
              <Link
                to="/login/mechanic"
                className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-sm font-medium text-emerald-300 transition hover:bg-emerald-500/20"
              >
                Mechanic Portal
              </Link>
              <Link
                to="/login/admin"
                className="rounded-lg border border-violet-500/30 bg-violet-500/10 px-3 py-1.5 text-sm font-medium text-violet-300 transition hover:bg-violet-500/20"
              >
                Admin Portal
              </Link>
            </div>
          )}
        </nav>

        {/* Mobile menu toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          className="inline-flex items-center justify-center rounded-lg border border-slate-800 p-2 text-slate-300 hover:bg-slate-900 hover:text-white md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-800 bg-slate-950 px-4 py-4 md:hidden">
          {user ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2">
                <span className="truncate text-sm font-medium text-white">
                  {displayName}
                </span>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${roleConfig.badgeClass}`}
                >
                  {roleConfig.label}
                </span>
              </div>

              <div className="flex flex-col gap-1">
                {roleConfig.links.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileOpen(false)}
                      className={({ isActive }) =>
                        `inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${
                          isActive
                            ? 'bg-slate-800 text-white'
                            : 'text-slate-300 hover:bg-slate-900'
                        }`
                      }
                    >
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </NavLink>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleLogout}
                disabled={signingOut}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-sm font-medium text-rose-300"
              >
                <LogOut className="h-4 w-4" />
                {signingOut ? 'Signing out...' : 'Logout'}
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <Link
                to="/login/customer"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg bg-amber-500 px-3 py-2 text-center text-sm font-semibold text-slate-950"
              >
                Customer Login
              </Link>
              <Link
                to="/login/mechanic"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-center text-sm font-medium text-emerald-300"
              >
                Mechanic Portal
              </Link>
              <Link
                to="/login/admin"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg border border-violet-500/30 bg-violet-500/10 px-3 py-2 text-center text-sm font-medium text-violet-300"
              >
                Admin Portal
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
