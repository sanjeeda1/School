import { useState, useEffect } from 'react';
import axios from 'axios';
import { getAuthHeaders, API } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Plus, MagnifyingGlass, PencilSimple, Trash, Student } from '@phosphor-icons/react';

export default function StudentsPage() {
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', email: '', class_id: '', parent_name: '', parent_phone: '', phone: '', gender: '', date_of_birth: '', address: '' });

  const headers = getAuthHeaders();

  const fetchData = async () => {
    try {
      const [sRes, cRes] = await Promise.all([
        axios.get(`${API}/students`, { headers, withCredentials: true }),
        axios.get(`${API}/classes`, { headers, withCredentials: true })
      ]);
      setStudents(sRes.data);
      setClasses(cRes.data);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({ name: '', email: '', class_id: '', parent_name: '', parent_phone: '', phone: '', gender: '', date_of_birth: '', address: '' });
    setDialogOpen(true);
  };

  const openEdit = (s) => {
    setEditing(s);
    setForm({ name: s.name, email: s.email, class_id: s.class_id || '', parent_name: s.parent_name || '', parent_phone: s.parent_phone || '', phone: s.phone || '', gender: s.gender || '', date_of_birth: s.date_of_birth || '', address: s.address || '' });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    try {
      if (editing) {
        await axios.put(`${API}/students/${editing.id}`, form, { headers, withCredentials: true });
      } else {
        await axios.post(`${API}/students`, form, { headers, withCredentials: true });
      }
      setDialogOpen(false);
      fetchData();
    } catch (err) { console.error(err); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this student?')) return;
    try {
      await axios.delete(`${API}/students/${id}`, { headers, withCredentials: true });
      fetchData();
    } catch (err) { console.error(err); }
  };

  const getClassName = (classId) => classes.find(c => c.id === classId)?.name || '—';
  const filtered = students.filter(s => s.name?.toLowerCase().includes(search.toLowerCase()) || s.email?.toLowerCase().includes(search.toLowerCase()));

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-6 h-6 border-2 border-[#002FA7] border-t-transparent animate-spin" /></div>;

  return (
    <div data-testid="students-page" className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight" style={{ fontFamily: 'Cabinet Grotesk, sans-serif' }}>Students</h1>
          <p className="text-sm text-zinc-500 mt-1">{students.length} total students</p>
        </div>
        <Button onClick={openCreate} className="bg-[#002FA7] hover:bg-[#002585] text-white rounded-none px-6 py-2.5 font-medium" data-testid="add-student-button">
          <Plus size={18} className="mr-2" /> Add Student
        </Button>
      </div>

      <div className="relative max-w-sm">
        <MagnifyingGlass size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
        <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search students..." className="pl-10 rounded-none border-black/20" data-testid="search-students-input" />
      </div>

      <div className="bg-white border border-black/10 overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="border-b border-black/10">
              <TableHead className="text-xs font-semibold uppercase tracking-[0.15em] text-zinc-500">Name</TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-[0.15em] text-zinc-500">Email</TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-[0.15em] text-zinc-500">Class</TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-[0.15em] text-zinc-500">Gender</TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-[0.15em] text-zinc-500">Parent</TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-[0.15em] text-zinc-500 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow><TableCell colSpan={6} className="text-center py-12 text-zinc-400">No students found</TableCell></TableRow>
            ) : (
              filtered.map((s) => (
                <TableRow key={s.id} className="border-b border-black/5 hover:bg-zinc-50/50 transition-colors">
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-zinc-100 flex items-center justify-center text-xs font-semibold uppercase text-zinc-600">
                        {s.name?.charAt(0)}
                      </div>
                      {s.name}
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-zinc-600">{s.email}</TableCell>
                  <TableCell className="text-sm">{getClassName(s.class_id)}</TableCell>
                  <TableCell className="text-sm capitalize">{s.gender || '—'}</TableCell>
                  <TableCell className="text-sm text-zinc-600">{s.parent_name || '—'}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => openEdit(s)} className="p-2 text-zinc-400 hover:text-[#002FA7] transition-colors" data-testid={`edit-student-${s.id}`}>
                        <PencilSimple size={16} />
                      </button>
                      <button onClick={() => handleDelete(s.id)} className="p-2 text-zinc-400 hover:text-[#FF2A00] transition-colors" data-testid={`delete-student-${s.id}`}>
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
        <DialogContent className="sm:max-w-lg rounded-sm border border-black/10 shadow-none" data-testid="student-dialog">
          <DialogHeader>
            <DialogTitle style={{ fontFamily: 'Cabinet Grotesk, sans-serif' }}>{editing ? 'Edit Student' : 'Add Student'}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Name</Label>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="rounded-none border-black/20" data-testid="student-name-input" />
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Email</Label>
                <Input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} type="email" className="rounded-none border-black/20" data-testid="student-email-input" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Class</Label>
                <Select value={form.class_id} onValueChange={(v) => setForm({ ...form, class_id: v })}>
                  <SelectTrigger className="rounded-none border-black/20" data-testid="student-class-select"><SelectValue placeholder="Select class" /></SelectTrigger>
                  <SelectContent>
                    {classes.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Gender</Label>
                <Select value={form.gender} onValueChange={(v) => setForm({ ...form, gender: v })}>
                  <SelectTrigger className="rounded-none border-black/20" data-testid="student-gender-select"><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="male">Male</SelectItem>
                    <SelectItem value="female">Female</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Parent Name</Label>
                <Input value={form.parent_name} onChange={(e) => setForm({ ...form, parent_name: e.target.value })} className="rounded-none border-black/20" data-testid="student-parent-name-input" />
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Parent Phone</Label>
                <Input value={form.parent_phone} onChange={(e) => setForm({ ...form, parent_phone: e.target.value })} className="rounded-none border-black/20" data-testid="student-parent-phone-input" />
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Phone</Label>
              <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="rounded-none border-black/20" data-testid="student-phone-input" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} className="rounded-none border-black/20" data-testid="cancel-student-button">Cancel</Button>
            <Button onClick={handleSave} className="bg-[#002FA7] hover:bg-[#002585] text-white rounded-none" data-testid="save-student-button">{editing ? 'Update' : 'Create'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
