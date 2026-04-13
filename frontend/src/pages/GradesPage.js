import { useState, useEffect } from 'react';
import axios from 'axios';
import { getAuthHeaders, API, useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Plus, Trash, Exam } from '@phosphor-icons/react';

export default function GradesPage() {
  const { user } = useAuth();
  const [grades, setGrades] = useState([]);
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({ student_id: '', class_id: '', subject: '', exam_type: 'midterm', marks: '', total_marks: '100', remarks: '' });
  const [filterClass, setFilterClass] = useState('');

  const headers = getAuthHeaders();

  const fetchData = async () => {
    try {
      const [gRes, sRes, cRes] = await Promise.all([
        axios.get(`${API}/grades${filterClass ? `?class_id=${filterClass}` : ''}`, { headers, withCredentials: true }),
        axios.get(`${API}/students`, { headers, withCredentials: true }).catch(() => ({ data: [] })),
        axios.get(`${API}/classes`, { headers, withCredentials: true })
      ]);
      setGrades(gRes.data);
      setStudents(sRes.data);
      setClasses(cRes.data);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, [filterClass]);

  const getStudentName = (sid) => students.find(s => s.id === sid)?.name || sid;
  const getClassName = (cid) => classes.find(c => c.id === cid)?.name || cid;

  const gradeColor = (letter) => {
    if (['A+', 'A'].includes(letter)) return 'bg-green-100 text-green-800 border-green-200';
    if (['B+', 'B'].includes(letter)) return 'bg-blue-100 text-blue-800 border-blue-200';
    if (letter === 'C') return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    if (letter === 'D') return 'bg-orange-100 text-orange-800 border-orange-200';
    return 'bg-red-100 text-red-800 border-red-200';
  };

  const handleSave = async () => {
    try {
      await axios.post(`${API}/grades`, {
        ...form,
        marks: parseFloat(form.marks),
        total_marks: parseFloat(form.total_marks)
      }, { headers, withCredentials: true });
      setDialogOpen(false);
      fetchData();
    } catch (err) { console.error(err); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this grade?')) return;
    try {
      await axios.delete(`${API}/grades/${id}`, { headers, withCredentials: true });
      fetchData();
    } catch (err) { console.error(err); }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-6 h-6 border-2 border-[#002FA7] border-t-transparent animate-spin" /></div>;

  return (
    <div data-testid="grades-page" className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight" style={{ fontFamily: 'Cabinet Grotesk, sans-serif' }}>Grades</h1>
          <p className="text-sm text-zinc-500 mt-1">{grades.length} grade records</p>
        </div>
        {(user?.role === 'admin' || user?.role === 'teacher') && (
          <Button onClick={() => { setForm({ student_id: '', class_id: '', subject: '', exam_type: 'midterm', marks: '', total_marks: '100', remarks: '' }); setDialogOpen(true); }} className="bg-[#002FA7] hover:bg-[#002585] text-white rounded-none px-6 py-2.5 font-medium" data-testid="add-grade-button">
            <Plus size={18} className="mr-2" /> Add Grade
          </Button>
        )}
      </div>

      <div className="flex items-center gap-4">
        <Select value={filterClass} onValueChange={setFilterClass}>
          <SelectTrigger className="w-48 rounded-none border-black/20" data-testid="filter-class-select">
            <SelectValue placeholder="All Classes" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Classes</SelectItem>
            {classes.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div className="bg-white border border-black/10 overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="border-b border-black/10">
              <TableHead className="text-xs font-semibold uppercase tracking-[0.15em] text-zinc-500">Student</TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-[0.15em] text-zinc-500">Class</TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-[0.15em] text-zinc-500">Subject</TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-[0.15em] text-zinc-500">Exam</TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-[0.15em] text-zinc-500 text-right">Marks</TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-[0.15em] text-zinc-500 text-right">%</TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-[0.15em] text-zinc-500 text-center">Grade</TableHead>
              {(user?.role === 'admin' || user?.role === 'teacher') && (
                <TableHead className="text-xs font-semibold uppercase tracking-[0.15em] text-zinc-500 text-right">Actions</TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {grades.length === 0 ? (
              <TableRow><TableCell colSpan={8} className="text-center py-12 text-zinc-400">No grades recorded</TableCell></TableRow>
            ) : (
              grades.map((g) => (
                <TableRow key={g.id} className="border-b border-black/5 hover:bg-zinc-50/50 transition-colors">
                  <TableCell className="font-medium">{getStudentName(g.student_id)}</TableCell>
                  <TableCell className="text-sm text-zinc-600">{getClassName(g.class_id)}</TableCell>
                  <TableCell className="text-sm">{g.subject}</TableCell>
                  <TableCell className="text-sm capitalize">{g.exam_type}</TableCell>
                  <TableCell className="text-sm text-right tabular-nums">{g.marks}/{g.total_marks}</TableCell>
                  <TableCell className="text-sm text-right tabular-nums font-medium">{g.percentage}%</TableCell>
                  <TableCell className="text-center">
                    <span className={`inline-block border px-2 py-0.5 text-xs font-semibold ${gradeColor(g.grade_letter)}`}>
                      {g.grade_letter}
                    </span>
                  </TableCell>
                  {(user?.role === 'admin' || user?.role === 'teacher') && (
                    <TableCell className="text-right">
                      <button onClick={() => handleDelete(g.id)} className="p-2 text-zinc-400 hover:text-[#FF2A00] transition-colors" data-testid={`delete-grade-${g.id}`}>
                        <Trash size={16} />
                      </button>
                    </TableCell>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg rounded-sm border border-black/10 shadow-none" data-testid="grade-dialog">
          <DialogHeader>
            <DialogTitle style={{ fontFamily: 'Cabinet Grotesk, sans-serif' }}>Add Grade</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Class</Label>
                <Select value={form.class_id} onValueChange={(v) => setForm({ ...form, class_id: v })}>
                  <SelectTrigger className="rounded-none border-black/20" data-testid="grade-class-select"><SelectValue placeholder="Select class" /></SelectTrigger>
                  <SelectContent>
                    {classes.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Student</Label>
                <Select value={form.student_id} onValueChange={(v) => setForm({ ...form, student_id: v })}>
                  <SelectTrigger className="rounded-none border-black/20" data-testid="grade-student-select"><SelectValue placeholder="Select student" /></SelectTrigger>
                  <SelectContent>
                    {students.filter(s => !form.class_id || s.class_id === form.class_id).map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Subject</Label>
                <Input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="Mathematics" className="rounded-none border-black/20" data-testid="grade-subject-input" />
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Exam Type</Label>
                <Select value={form.exam_type} onValueChange={(v) => setForm({ ...form, exam_type: v })}>
                  <SelectTrigger className="rounded-none border-black/20" data-testid="grade-exam-select"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="midterm">Midterm</SelectItem>
                    <SelectItem value="final">Final</SelectItem>
                    <SelectItem value="quiz">Quiz</SelectItem>
                    <SelectItem value="assignment">Assignment</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Marks</Label>
                <Input value={form.marks} onChange={(e) => setForm({ ...form, marks: e.target.value })} type="number" className="rounded-none border-black/20" data-testid="grade-marks-input" />
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Total Marks</Label>
                <Input value={form.total_marks} onChange={(e) => setForm({ ...form, total_marks: e.target.value })} type="number" className="rounded-none border-black/20" data-testid="grade-total-marks-input" />
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Remarks</Label>
              <Input value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} className="rounded-none border-black/20" data-testid="grade-remarks-input" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} className="rounded-none border-black/20">Cancel</Button>
            <Button onClick={handleSave} className="bg-[#002FA7] hover:bg-[#002585] text-white rounded-none" data-testid="save-grade-button">Save Grade</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
