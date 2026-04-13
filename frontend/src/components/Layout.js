import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
  GraduationCap, House, Student, Chalkboard, ChalkboardTeacher,
  CalendarCheck, Exam, CurrencyDollar, Megaphone, SignOut, List, X
} from '@phosphor-icons/react';

const adminLinks = [
  { to: '/dashboard', label: 'Dashboard', icon: House },
  { to: '/students', label: 'Students', icon: Student },
  { to: '/teachers', label: 'Teachers', icon: ChalkboardTeacher },
  { to: '/classes', label: 'Classes', icon: Chalkboard },
  { to: '/attendance', label: 'Attendance', icon: CalendarCheck },
  { to: '/grades', label: 'Grades', icon: Exam },
  { to: '/fees', label: 'Fees', icon: CurrencyDollar },
  { to: '/announcements', label: 'Announcements', icon: Megaphone },
];

const teacherLinks = [
  { to: '/dashboard', label: 'Dashboard', icon: House },
  { to: '/classes', label: 'My Classes', icon: Chalkboard },
  { to: '/attendance', label: 'Attendance', icon: CalendarCheck },
  { to: '/grades', label: 'Grades', icon: Exam },
  { to: '/announcements', label: 'Announcements', icon: Megaphone },
];

const studentLinks = [
  { to: '/dashboard', label: 'Dashboard', icon: House },
  { to: '/attendance', label: 'Attendance', icon: CalendarCheck },
  { to: '/grades', label: 'My Grades', icon: Exam },
  { to: '/fees', label: 'My Fees', icon: CurrencyDollar },
  { to: '/announcements', label: 'Announcements', icon: Megaphone },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const links = user?.role === 'admin' ? adminLinks : user?.role === 'teacher' ? teacherLinks : studentLinks;

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="flex h-screen overflow-hidden bg-[#F9F9FC]" data-testid="app-layout">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/30 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-60 bg-white border-r border-black/10 flex flex-col transform transition-transform duration-200 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        data-testid="sidebar"
      >
        {/* Logo */}
        <div className="h-16 flex items-center gap-3 px-5 border-b border-black/10 shrink-0">
          <div className="w-8 h-8 bg-[#002FA7] flex items-center justify-center">
            <GraduationCap size={20} weight="fill" className="text-white" />
          </div>
          <span className="font-bold text-base tracking-tight" style={{ fontFamily: 'Cabinet Grotesk, sans-serif' }}>
            SchoolDesk
          </span>
          <button className="lg:hidden ml-auto" onClick={() => setSidebarOpen(false)}>
            <X size={20} />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 py-4 px-3 space-y-0.5 overflow-y-auto">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-400 px-3 mb-3">
            {user?.role === 'admin' ? 'Administration' : user?.role === 'teacher' ? 'Teaching' : 'Student Portal'}
          </p>
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'text-[#002FA7] border-l-2 border-[#002FA7] bg-blue-50/50'
                    : 'text-zinc-600 hover:text-[#0A0A0B] border-l-2 border-transparent'
                }`
              }
              data-testid={`nav-${to.replace('/', '')}`}
            >
              <Icon size={20} weight="regular" />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* User */}
        <div className="border-t border-black/10 p-4 shrink-0">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 bg-zinc-200 flex items-center justify-center text-xs font-semibold text-zinc-700 uppercase">
              {user?.name?.charAt(0) || 'U'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{user?.name}</p>
              <p className="text-xs text-zinc-500 capitalize">{user?.role}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 text-sm text-zinc-500 hover:text-[#FF2A00] transition-colors w-full"
            data-testid="logout-button"
          >
            <SignOut size={18} />
            Sign out
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="h-16 bg-white/80 backdrop-blur-xl border-b border-black/10 flex items-center px-4 md:px-8 shrink-0 sticky top-0 z-30">
          <button
            className="lg:hidden mr-4"
            onClick={() => setSidebarOpen(true)}
            data-testid="mobile-menu-button"
          >
            <List size={24} />
          </button>
          <div className="flex-1" />
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-400 hidden sm:block">
              {user?.role}
            </span>
            <div className="w-8 h-8 bg-[#002FA7] flex items-center justify-center text-xs font-semibold text-white uppercase">
              {user?.name?.charAt(0) || 'U'}
            </div>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
