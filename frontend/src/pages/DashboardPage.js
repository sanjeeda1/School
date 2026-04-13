import { useState, useEffect } from 'react';
import axios from 'axios';
import { getAuthHeaders, API, useAuth } from '../contexts/AuthContext';
import {
  Student, ChalkboardTeacher, Chalkboard, CurrencyDollar,
  CalendarCheck, Megaphone, TrendUp, ArrowRight
} from '@phosphor-icons/react';
import { useNavigate } from 'react-router-dom';

const StatCard = ({ icon: Icon, label, value, color, onClick }) => (
  <button
    onClick={onClick}
    className="bg-white border border-black/10 p-6 text-left w-full hover:border-black/20 transition-colors"
    data-testid={`stat-${label.toLowerCase().replace(/\s/g, '-')}`}
  >
    <div className="flex items-start justify-between mb-4">
      <div className={`w-10 h-10 flex items-center justify-center ${color}`}>
        <Icon size={22} weight="fill" className="text-white" />
      </div>
      <ArrowRight size={16} className="text-zinc-300" />
    </div>
    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500 mb-1">{label}</p>
    <p className="text-3xl font-bold tracking-tight tabular-nums" style={{ fontFamily: 'Cabinet Grotesk, sans-serif' }}>
      {value}
    </p>
  </button>
);

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, annRes] = await Promise.all([
          axios.get(`${API}/dashboard/stats`, { headers: getAuthHeaders(), withCredentials: true }),
          axios.get(`${API}/announcements`, { headers: getAuthHeaders(), withCredentials: true })
        ]);
        setStats(statsRes.data);
        setAnnouncements(annRes.data.slice(0, 5));
      } catch (err) {
        console.error('Failed to fetch dashboard data', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-6 h-6 border-2 border-[#002FA7] border-t-transparent animate-spin" />
    </div>
  );

  const priorityColors = { high: 'bg-red-100 text-red-800 border-red-200', normal: 'bg-zinc-100 text-zinc-800 border-zinc-200', low: 'bg-green-100 text-green-800 border-green-200' };

  return (
    <div data-testid="dashboard-page" className="space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight" style={{ fontFamily: 'Cabinet Grotesk, sans-serif' }}>
          Welcome back, {user?.name}
        </h1>
        <p className="text-sm text-zinc-500 mt-1">
          {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </p>
      </div>

      {/* Stats Grid */}
      {user?.role === 'admin' && stats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard icon={Student} label="Students" value={stats.student_count} color="bg-[#002FA7]" onClick={() => navigate('/students')} />
          <StatCard icon={ChalkboardTeacher} label="Teachers" value={stats.teacher_count} color="bg-zinc-800" onClick={() => navigate('/teachers')} />
          <StatCard icon={Chalkboard} label="Classes" value={stats.class_count} color="bg-zinc-600" onClick={() => navigate('/classes')} />
          <StatCard icon={CurrencyDollar} label="Revenue" value={`$${(stats.total_revenue || 0).toLocaleString()}`} color="bg-[#00C853]" onClick={() => navigate('/fees')} />
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Quick Stats */}
        {user?.role === 'admin' && stats && (
          <div className="xl:col-span-1 bg-white border border-black/10 p-6">
            <h3 className="text-lg font-medium tracking-tight mb-4" style={{ fontFamily: 'Cabinet Grotesk, sans-serif' }}>
              Quick Stats
            </h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between py-3 border-b border-black/5">
                <div className="flex items-center gap-3">
                  <CalendarCheck size={18} className="text-zinc-400" />
                  <span className="text-sm text-zinc-600">Today's Attendance</span>
                </div>
                <span className="text-sm font-semibold tabular-nums">{stats.today_attendance}</span>
              </div>
              <div className="flex items-center justify-between py-3 border-b border-black/5">
                <div className="flex items-center gap-3">
                  <CurrencyDollar size={18} className="text-zinc-400" />
                  <span className="text-sm text-zinc-600">Pending Fees</span>
                </div>
                <span className="text-sm font-semibold tabular-nums text-[#FF2A00]">{stats.pending_fees}</span>
              </div>
              <div className="flex items-center justify-between py-3">
                <div className="flex items-center gap-3">
                  <Megaphone size={18} className="text-zinc-400" />
                  <span className="text-sm text-zinc-600">Announcements</span>
                </div>
                <span className="text-sm font-semibold tabular-nums">{stats.announcement_count}</span>
              </div>
            </div>
          </div>
        )}

        {/* Announcements */}
        <div className={`bg-white border border-black/10 p-6 ${user?.role === 'admin' ? 'xl:col-span-2' : 'xl:col-span-3'}`}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium tracking-tight" style={{ fontFamily: 'Cabinet Grotesk, sans-serif' }}>
              Recent Announcements
            </h3>
            <button
              onClick={() => navigate('/announcements')}
              className="text-xs font-semibold uppercase tracking-[0.2em] text-[#002FA7] hover:text-[#002585] transition-colors"
              data-testid="view-all-announcements"
            >
              View All
            </button>
          </div>
          {announcements.length === 0 ? (
            <p className="text-sm text-zinc-400 py-8 text-center">No announcements yet</p>
          ) : (
            <div className="space-y-0">
              {announcements.map((a) => (
                <div key={a.id} className="py-3 border-b border-black/5 last:border-0">
                  <div className="flex items-start gap-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm font-medium">{a.title}</span>
                        <span className={`text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 border ${priorityColors[a.priority] || priorityColors.normal}`}>
                          {a.priority}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-500 line-clamp-1">{a.content}</p>
                    </div>
                    <span className="text-xs text-zinc-400 whitespace-nowrap">
                      {a.created_at ? new Date(a.created_at).toLocaleDateString() : ''}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
