import { useState, useEffect, useRef } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Library,
  PlusCircle,
  Users2,
  Sparkles,
  FileText,
  Settings,
  LogOut,
  Menu,
  X,
  Radar,
  Search,
  Bell,
  Calendar,
  ChevronDown,
  Activity,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { formatRelativeTime } from '../utils/constants';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/library', label: 'Advertisement Library', icon: Library },
  { to: '/collection', label: 'Collect Advertisements', icon: PlusCircle },
  { to: '/competitors', label: 'Competitor Analysis', icon: Users2 },
  { to: '/insights', label: 'AI Insights', icon: Sparkles },
  { to: '/reports', label: 'Reports', icon: FileText },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);

  const notifRef = useRef(null);
  const profileRef = useRef(null);

  // Sync top search bar with /library?search=...
  useEffect(() => {
    if (location.pathname === '/library') {
      const q = new URLSearchParams(location.search).get('search') || '';
      setGlobalQuery(q);
    }
  }, [location.pathname, location.search]);

  // Load real recent activity for the notifications bell
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { data } = await api.get('/dashboard/overview');
        if (active) setNotifications(data.recentActivity || []);
      } catch {
        // leave empty silently
      }
    })();
    return () => { active = false; };
  }, [location.pathname]);

  // Close popovers on outside click
  useEffect(() => {
    const onDocClick = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const handleGlobalSearch = (e) => {
    e.preventDefault();
    const q = globalQuery.trim();
    navigate(q ? `/library?search=${encodeURIComponent(q)}` : '/library');
  };

  const handleLogout = async () => {
    await logout();
    navigate('/auth');
  };

  const initials = (user?.name || 'AR')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const currentDateLabel = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const SidebarContent = () => (
    <div className="flex h-full flex-col bg-[#0B1221] text-slate-300 border-r border-slate-800/80">
      {/* Brand */}
      <div className="flex h-16 items-center justify-between border-b border-slate-800/70 px-5">
        <button
          type="button"
          onClick={() => { navigate('/dashboard'); setSidebarOpen(false); }}
          className="flex items-center gap-3 text-left"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 via-indigo-500 to-violet-600 text-white shadow-lg shadow-blue-950/60">
            <Radar className="h-5 w-5" />
          </div>
          <div>
            <p className="text-base font-extrabold tracking-tight text-white">AdScope</p>
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-blue-300/80">
              Intelligence Suite
            </p>
          </div>
        </button>
        <button
          onClick={() => setSidebarOpen(false)}
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
        <p className="px-3.5 pb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
          Analytics
        </p>
        {NAV_ITEMS.slice(0, 5).map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `group relative flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition duration-150 ${
                isActive
                  ? 'bg-gradient-to-r from-blue-600/95 to-violet-600/90 text-white shadow-md shadow-blue-950/50'
                  : 'text-slate-300/90 hover:bg-white/[0.06] hover:text-white'
              }`
            }
          >
            <Icon className="h-[18px] w-[18px] shrink-0" />
            <span className="truncate">{label}</span>
          </NavLink>
        ))}

        <p className="px-3.5 pt-5 pb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
          Management
        </p>
        {NAV_ITEMS.slice(5).map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `group relative flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition duration-150 ${
                isActive
                  ? 'bg-gradient-to-r from-blue-600/95 to-violet-600/90 text-white shadow-md shadow-blue-950/50'
                  : 'text-slate-300/90 hover:bg-white/[0.06] hover:text-white'
              }`
            }
          >
            <Icon className="h-[18px] w-[18px] shrink-0" />
            <span className="truncate">{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Bottom Workspace Card */}
      <div className="border-t border-slate-800/70 p-3.5">
        <div className="rounded-xl bg-white/[0.04] p-3 border border-white/[0.06]">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-violet-600 text-xs font-bold text-white shadow-sm">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">{user?.name}</p>
              <p className="truncate text-[11px] text-slate-400">{user?.organization || user?.jobTitle || 'Research Workspace'}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-white/[0.05] px-3 py-1.5 text-xs font-semibold text-slate-300 transition hover:bg-rose-500/20 hover:text-rose-200"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F5F7FB]">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
          <div className="relative w-64 max-w-[85vw]">
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        {/* Commercial Top Navigation Bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          {/* Left: Hamburger + Global Search */}
          <div className="flex flex-1 items-center gap-3 max-w-xl">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <form onSubmit={handleGlobalSearch} className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={globalQuery}
                onChange={(e) => setGlobalQuery(e.target.value)}
                placeholder="Search brands, headlines, CTAs, platforms..."
                className="w-full rounded-xl border border-slate-200/90 bg-slate-50/80 py-2 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
              />
            </form>
          </div>

          {/* Right: Current Date, Notifications, User Profile */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Current Date */}
            <div className="hidden items-center gap-1.5 rounded-xl border border-slate-200/80 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600 md:inline-flex">
              <Calendar className="h-3.5 w-3.5 text-blue-600" />
              <span>{currentDateLabel}</span>
            </div>

            {/* Notification Bell */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => { setNotifOpen((v) => !v); setProfileOpen(false); }}
                className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/90 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {notifications.length > 0 && (
                  <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-violet-600 ring-2 ring-white" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft">
                  <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Recent Activity</span>
                    <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
                      {notifications.length}
                    </span>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-500">
                        No recent activity yet. Actions like ad imports, analyses, and reports will appear here.
                      </div>
                    ) : (
                      notifications.slice(0, 6).map((item) => (
                        <div key={item._id} className="flex gap-3 px-4 py-3 hover:bg-slate-50">
                          <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                            <Activity className="h-3.5 w-3.5" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold text-slate-900">{item.title}</p>
                            <p className="truncate text-[11px] text-slate-500">{item.description}</p>
                            <p className="mt-0.5 text-[10px] text-slate-400">{formatRelativeTime(item.createdAt)}</p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Dropdown */}
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => { setProfileOpen((v) => !v); setNotifOpen(false); }}
                className="flex items-center gap-2.5 rounded-xl border border-slate-200/90 bg-white py-1 pl-1 pr-2.5 transition hover:bg-slate-50"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-violet-600 text-[11px] font-bold text-white">
                  {initials}
                </div>
                <div className="hidden text-left sm:block">
                  <p className="max-w-[120px] truncate text-xs font-bold leading-tight text-slate-900">{user?.name}</p>
                  <p className="max-w-[120px] truncate text-[10px] leading-tight text-slate-500">{user?.jobTitle || 'Analyst'}</p>
                </div>
                <ChevronDown className="hidden h-3.5 w-3.5 text-slate-400 sm:block" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-56 overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-soft">
                  <div className="border-b border-slate-100 px-3 py-2.5">
                    <p className="truncate text-sm font-bold text-slate-900">{user?.name}</p>
                    <p className="truncate text-xs text-slate-500">{user?.email}</p>
                  </div>
                  <button
                    onClick={() => { setProfileOpen(false); navigate('/settings'); }}
                    className="mt-1 flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Settings className="h-4 w-4 text-slate-400" />
                    Settings &amp; Profile
                  </button>
                  <button
                    onClick={() => { setProfileOpen(false); navigate('/analysis'); }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Sparkles className="h-4 w-4 text-violet-500" />
                    NLP Copy Tester
                  </button>
                  <button
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1460px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
