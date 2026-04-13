import { useState, useEffect } from 'react';
import axios from 'axios';
import { getAuthHeaders, API, useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Calendar } from '../components/ui/calendar';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { CalendarCheck, Check, X as XIcon, Clock } from '@phosphor-icons/react';
import { format } from 'date-fns';

export default function AttendancePage() {
  const { user } = useAuth();
  const [classes, setClasses] = useState([]);
  const [students, setStudents] = useState([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [attendance, setAttendance] = useState({});
  const [existingRecords, setExistingRecords] = useState([]);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  const headers = getAuthHeaders();
  const dateStr = format(selectedDate, 'yyyy-MM-dd');

  useEffect(() => {
    const fetchClasses = async () => {
      try {
        const [cRes, sRes] = await Promise.all([
          axios.get(`${API}/classes`, { headers, withCredentials: true }),
          axios.get(`${API}/students`, { headers, withCredentials: true }).catch(() => ({ data: [] }))
        ]);
        setClasses(cRes.data);
        setStudents(sRes.data);
      } catch (err) { console.error(err); }
      finally { setLoading(false); }
    };
    fetchClasses();
  }, []);

  useEffect(() => {
    if (!selectedClass) return;
    const fetchAttendance = async () => {
      try {
        const res = await axios.get(`${API}/attendance?class_id=${selectedClass}&date=${dateStr}`, { headers, withCredentials: true });
        setExistingRecords(res.data);
        const map = {};
        res.data.forEach(r => { map[r.student_id] = r.status; });
        setAttendance(map);
      } catch (err) { console.error(err); }
    };
    fetchAttendance();
  }, [selectedClass, dateStr]);

  const classStudents = students.filter(s => s.class_id === selectedClass);

  const toggleStatus = (studentId) => {
    setAttendance(prev => {
      const current = prev[studentId] || 'present';
      const next = current === 'present' ? 'absent' : current === 'absent' ? 'late' : 'present';
      return { ...prev, [studentId]: next };
    });
  };

  const handleSave = async () => {
    if (!selectedClass) return;
    setSaving(true);
    try {
      const records = classStudents.map(s => ({ student_id: s.id, status: attendance[s.id] || 'present' }));
      await axios.post(`${API}/attendance`, { class_id: selectedClass, date: dateStr, records }, { headers, withCredentials: true });
    } catch (err) { console.error(err); }
    finally { setSaving(false); }
  };

  const statusConfig = {
    present: { bg: 'bg-green-100 border-green-200 text-green-800', icon: Check, label: 'Present' },
    absent: { bg: 'bg-red-100 border-red-200 text-red-800', icon: XIcon, label: 'Absent' },
    late: { bg: 'bg-yellow-100 border-yellow-200 text-yellow-800', icon: Clock, label: 'Late' }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-6 h-6 border-2 border-[#002FA7] border-t-transparent animate-spin" /></div>;

  return (
    <div data-testid="attendance-page" className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight" style={{ fontFamily: 'Cabinet Grotesk, sans-serif' }}>Attendance</h1>
        <p className="text-sm text-zinc-500 mt-1">Mark and track student attendance</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
        {/* Sidebar - Calendar & Class Select */}
        <div className="xl:col-span-1 space-y-4">
          <div className="bg-white border border-black/10 p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500 mb-3">Select Class</p>
            <Select value={selectedClass} onValueChange={setSelectedClass}>
              <SelectTrigger className="rounded-none border-black/20" data-testid="attendance-class-select">
                <SelectValue placeholder="Choose a class" />
              </SelectTrigger>
              <SelectContent>
                {classes.map(c => <SelectItem key={c.id} value={c.id}>{c.name} - {c.grade}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div className="bg-white border border-black/10 p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500 mb-3">Select Date</p>
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={(d) => d && setSelectedDate(d)}
              className="rounded-none"
              data-testid="attendance-calendar"
            />
          </div>

          {selectedClass && classStudents.length > 0 && (user?.role === 'admin' || user?.role === 'teacher') && (
            <Button onClick={handleSave} disabled={saving} className="w-full bg-[#002FA7] hover:bg-[#002585] text-white rounded-none py-2.5 font-medium" data-testid="save-attendance-button">
              {saving ? 'Saving...' : 'Save Attendance'}
            </Button>
          )}
        </div>

        {/* Main - Attendance Table */}
        <div className="xl:col-span-3">
          {!selectedClass ? (
            <div className="bg-white border border-black/10 flex flex-col items-center justify-center py-20 text-center">
              <CalendarCheck size={48} className="text-zinc-200 mb-4" />
              <p className="text-sm text-zinc-400">Select a class to mark attendance</p>
            </div>
          ) : classStudents.length === 0 ? (
            <div className="bg-white border border-black/10 flex flex-col items-center justify-center py-20 text-center">
              <p className="text-sm text-zinc-400">No students in this class</p>
            </div>
          ) : (
            <div className="bg-white border border-black/10 overflow-hidden">
              <div className="px-6 py-4 border-b border-black/10 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">{classes.find(c => c.id === selectedClass)?.name}</p>
                  <p className="text-xs text-zinc-500">{format(selectedDate, 'EEEE, MMMM d, yyyy')}</p>
                </div>
                <div className="flex gap-4 text-xs">
                  <span className="text-green-700">{Object.values(attendance).filter(v => v === 'present').length} Present</span>
                  <span className="text-red-700">{Object.values(attendance).filter(v => v === 'absent').length} Absent</span>
                  <span className="text-yellow-700">{Object.values(attendance).filter(v => v === 'late').length} Late</span>
                </div>
              </div>
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-black/10">
                    <TableHead className="text-xs font-semibold uppercase tracking-[0.15em] text-zinc-500">#</TableHead>
                    <TableHead className="text-xs font-semibold uppercase tracking-[0.15em] text-zinc-500">Student</TableHead>
                    <TableHead className="text-xs font-semibold uppercase tracking-[0.15em] text-zinc-500 text-center">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {classStudents.map((s, idx) => {
                    const status = attendance[s.id] || 'present';
                    const cfg = statusConfig[status];
                    return (
                      <TableRow key={s.id} className="border-b border-black/5">
                        <TableCell className="text-sm text-zinc-400 tabular-nums w-12">{idx + 1}</TableCell>
                        <TableCell className="font-medium">{s.name}</TableCell>
                        <TableCell className="text-center">
                          <button
                            onClick={() => toggleStatus(s.id)}
                            className={`inline-flex items-center gap-1.5 border px-3 py-1 text-xs font-semibold uppercase tracking-wider ${cfg.bg} transition-colors`}
                            data-testid={`attendance-toggle-${s.id}`}
                          >
                            <cfg.icon size={14} weight="bold" />
                            {cfg.label}
                          </button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
