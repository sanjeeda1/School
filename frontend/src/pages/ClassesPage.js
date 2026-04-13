import { useState, useEffect } from 'react';
import axios from 'axios';
import { getAuthHeaders, API } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Plus, PencilSimple, Trash } from '@phosphor-icons/react';

export default function ClassesPage() {
  const [classes, setClasses] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', grade: '', section: '', teacher_id: '', subjects: '', room: '', capacity: 40 });

  const headers = getAuthHeaders();

  const fetchData = async () => {
    try {
      const [cRes, tRes] = await Promise.all([
        axios.get(`${API}/classes`, { headers, withCredentials: true }),
        axios.get(`${API}/teachers`, { headers, withCredentials: true }).catch(() => ({ data: [] }))
      ]);
      setClasses(cRes.data);
      setTeachers(tRes.data);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({ name: '', grade: '', section: '', teacher_id: '', subjects: '', room: '', capacity: 40 });
    setDialogOpen(true);
  };

  const openEdit = (c) => {
    setEditing(c);
    setForm({ name: c.name, grade: c.grade, section: c.section || '', teacher_id: c.teacher_id || '', subjects: (c.subjects || []).join(', '), room: c.room || '', capacity: c.capacity || 40 });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    try {
      const data = { ...form, subjects: form.subjects.split(',').map(s => s.trim()).filter(Boolean), capacity: parseInt(form.capacity) || 40 };
      if (editing) {
        await axios.put(`${API}/classes/${editing.id}`, data, { headers, withCredentials: true });
      } else {
        await axios.post(`${API}/classes`, data, { headers, withCredentials: true });
      }
      setDialogOpen(false);
      fetchData();
    } catch (err) { console.error(err); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this class?')) return;
    try {
      await axios.delete(`${API}/classes/${id}`, { headers, withCredentials: true });
      fetchData();
    } catch (err) { console.error(err); }
  };

  const getTeacherName = (tid) => teachers.find(t => t.id === tid)?.name || '—';

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-6 h-6 border-2 border-[#002FA7] border-t-transparent animate-spin" /></div>;

  return (
    <div data-testid="classes-page" className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight" style={{ fontFamily: 'Cabinet Grotesk, sans-serif' }}>Classes</h1>
          <p className="text-sm text-zinc-500 mt-1">{classes.length} total classes</p>
        </div>
        <Button onClick={openCreate} className="bg-[#002FA7] hover:bg-[#002585] text-white rounded-none px-6 py-2.5 font-medium" data-testid="add-class-button">
          <Plus size={18} className="mr-2" /> Add Class
        </Button>
      </div>

      <div className="bg-white border border-black/10 overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="border-b border-black/10">
              <TableHead className="text-xs font-semibold uppercase tracking-[0.15em] text-zinc-500">Class Name</TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-[0.15em] text-zinc-500">Grade</TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-[0.15em] text-zinc-500">Section</TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-[0.15em] text-zinc-500">Teacher</TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-[0.15em] text-zinc-500">Subjects</TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-[0.15em] text-zinc-500">Room</TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-[0.15em] text-zinc-500 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {classes.length === 0 ? (
              <TableRow><TableCell colSpan={7} className="text-center py-12 text-zinc-400">No classes found</TableCell></TableRow>
            ) : (
              classes.map((c) => (
                <TableRow key={c.id} className="border-b border-black/5 hover:bg-zinc-50/50 transition-colors">
                  <TableCell className="font-medium">{c.name}</TableCell>
                  <TableCell className="text-sm">{c.grade}</TableCell>
                  <TableCell className="text-sm">{c.section || '—'}</TableCell>
                  <TableCell className="text-sm text-zinc-600">{getTeacherName(c.teacher_id)}</TableCell>
                  <TableCell className="text-sm">
                    <div className="flex flex-wrap gap-1">
                      {(c.subjects || []).map((s, i) => (
                        <span key={i} className="bg-zinc-100 text-zinc-700 border border-zinc-200 px-2 py-0.5 text-xs font-medium">{s}</span>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-zinc-600">{c.room || '—'}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => openEdit(c)} className="p-2 text-zinc-400 hover:text-[#002FA7] transition-colors" data-testid={`edit-class-${c.id}`}>
                        <PencilSimple size={16} />
                      </button>
                      <button onClick={() => handleDelete(c.id)} className="p-2 text-zinc-400 hover:text-[#FF2A00] transition-colors" data-testid={`delete-class-${c.id}`}>
                        <Trash size={16} />
                      </button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg rounded-sm border border-black/10 shadow-none" data-testid="class-dialog">
          <DialogHeader>
            <DialogTitle style={{ fontFamily: 'Cabinet Grotesk, sans-serif' }}>{editing ? 'Edit Class' : 'Add Class'}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Name</Label>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="rounded-none border-black/20" data-testid="class-name-input" />
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Grade</Label>
                <Input value={form.grade} onChange={(e) => setForm({ ...form, grade: e.target.value })} className="rounded-none border-black/20" data-testid="class-grade-input" />
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Section</Label>
                <Input value={form.section} onChange={(e) => setForm({ ...form, section: e.target.value })} className="rounded-none border-black/20" data-testid="class-section-input" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Teacher</Label>
                <Select value={form.teacher_id} onValueChange={(v) => setForm({ ...form, teacher_id: v })}>
                  <SelectTrigger className="rounded-none border-black/20" data-testid="class-teacher-select"><SelectValue placeholder="Select teacher" /></SelectTrigger>
                  <SelectContent>
                    {teachers.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Room</Label>
                <Input value={form.room} onChange={(e) => setForm({ ...form, room: e.target.value })} className="rounded-none border-black/20" data-testid="class-room-input" />
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Subjects (comma separated)</Label>
              <Input value={form.subjects} onChange={(e) => setForm({ ...form, subjects: e.target.value })} placeholder="Math, Science, English" className="rounded-none border-black/20" data-testid="class-subjects-input" />
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Capacity</Label>
              <Input value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} type="number" className="rounded-none border-black/20" data-testid="class-capacity-input" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} className="rounded-none border-black/20">Cancel</Button>
            <Button onClick={handleSave} className="bg-[#002FA7] hover:bg-[#002585] text-white rounded-none" data-testid="save-class-button">{editing ? 'Update' : 'Create'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
