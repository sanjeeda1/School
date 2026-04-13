import { useState, useEffect } from 'react';
import axios from 'axios';
import { getAuthHeaders, API } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Plus, MagnifyingGlass, PencilSimple, Trash } from '@phosphor-icons/react';

export default function TeachersPage() {
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', email: '', subjects: '', phone: '', qualification: '', address: '' });

  const headers = getAuthHeaders();

  const fetchData = async () => {
    try {
      const res = await axios.get(`${API}/teachers`, { headers, withCredentials: true });
      setTeachers(res.data);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({ name: '', email: '', subjects: '', phone: '', qualification: '', address: '' });
    setDialogOpen(true);
  };

  const openEdit = (t) => {
    setEditing(t);
    setForm({ name: t.name, email: t.email, subjects: (t.subjects || []).join(', '), phone: t.phone || '', qualification: t.qualification || '', address: t.address || '' });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    try {
      const data = { ...form, subjects: form.subjects.split(',').map(s => s.trim()).filter(Boolean) };
      if (editing) {
        await axios.put(`${API}/teachers/${editing.id}`, data, { headers, withCredentials: true });
      } else {
        await axios.post(`${API}/teachers`, data, { headers, withCredentials: true });
      }
      setDialogOpen(false);
      fetchData();
    } catch (err) { console.error(err); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this teacher?')) return;
    try {
      await axios.delete(`${API}/teachers/${id}`, { headers, withCredentials: true });
      fetchData();
    } catch (err) { console.error(err); }
  };

  const filtered = teachers.filter(t => t.name?.toLowerCase().includes(search.toLowerCase()) || t.email?.toLowerCase().includes(search.toLowerCase()));

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-6 h-6 border-2 border-[#002FA7] border-t-transparent animate-spin" /></div>;

  return (
    <div data-testid="teachers-page" className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight" style={{ fontFamily: 'Cabinet Grotesk, sans-serif' }}>Teachers</h1>
          <p className="text-sm text-zinc-500 mt-1">{teachers.length} total teachers</p>
        </div>
        <Button onClick={openCreate} className="bg-[#002FA7] hover:bg-[#002585] text-white rounded-none px-6 py-2.5 font-medium" data-testid="add-teacher-button">
          <Plus size={18} className="mr-2" /> Add Teacher
        </Button>
      </div>

      <div className="relative max-w-sm">
        <MagnifyingGlass size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
        <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search teachers..." className="pl-10 rounded-none border-black/20" data-testid="search-teachers-input" />
      </div>

      <div className="bg-white border border-black/10 overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="border-b border-black/10">
              <TableHead className="text-xs font-semibold uppercase tracking-[0.15em] text-zinc-500">Name</TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-[0.15em] text-zinc-500">Email</TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-[0.15em] text-zinc-500">Subjects</TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-[0.15em] text-zinc-500">Qualification</TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-[0.15em] text-zinc-500">Phone</TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-[0.15em] text-zinc-500 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow><TableCell colSpan={6} className="text-center py-12 text-zinc-400">No teachers found</TableCell></TableRow>
            ) : (
              filtered.map((t) => (
                <TableRow key={t.id} className="border-b border-black/5 hover:bg-zinc-50/50 transition-colors">
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-zinc-800 flex items-center justify-center text-xs font-semibold uppercase text-white">
                        {t.name?.charAt(0)}
                      </div>
                      {t.name}
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-zinc-600">{t.email}</TableCell>
                  <TableCell className="text-sm">
                    <div className="flex flex-wrap gap-1">
                      {(t.subjects || []).map((s, i) => (
                        <span key={i} className="bg-zinc-100 text-zinc-700 border border-zinc-200 px-2 py-0.5 text-xs font-medium">{s}</span>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-zinc-600">{t.qualification || '—'}</TableCell>
                  <TableCell className="text-sm text-zinc-600">{t.phone || '—'}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => openEdit(t)} className="p-2 text-zinc-400 hover:text-[#002FA7] transition-colors" data-testid={`edit-teacher-${t.id}`}>
                        <PencilSimple size={16} />
                      </button>
                      <button onClick={() => handleDelete(t.id)} className="p-2 text-zinc-400 hover:text-[#FF2A00] transition-colors" data-testid={`delete-teacher-${t.id}`}>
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
        <DialogContent className="sm:max-w-lg rounded-sm border border-black/10 shadow-none" data-testid="teacher-dialog">
          <DialogHeader>
            <DialogTitle style={{ fontFamily: 'Cabinet Grotesk, sans-serif' }}>{editing ? 'Edit Teacher' : 'Add Teacher'}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Name</Label>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="rounded-none border-black/20" data-testid="teacher-name-input" />
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Email</Label>
                <Input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} type="email" className="rounded-none border-black/20" data-testid="teacher-email-input" />
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Subjects (comma separated)</Label>
              <Input value={form.subjects} onChange={(e) => setForm({ ...form, subjects: e.target.value })} placeholder="Math, Science, English" className="rounded-none border-black/20" data-testid="teacher-subjects-input" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Qualification</Label>
                <Input value={form.qualification} onChange={(e) => setForm({ ...form, qualification: e.target.value })} className="rounded-none border-black/20" data-testid="teacher-qualification-input" />
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Phone</Label>
                <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="rounded-none border-black/20" data-testid="teacher-phone-input" />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} className="rounded-none border-black/20" data-testid="cancel-teacher-button">Cancel</Button>
            <Button onClick={handleSave} className="bg-[#002FA7] hover:bg-[#002585] text-white rounded-none" data-testid="save-teacher-button">{editing ? 'Update' : 'Create'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
