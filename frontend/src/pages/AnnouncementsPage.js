import { useState, useEffect } from 'react';
import axios from 'axios';
import { getAuthHeaders, API, useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Plus, Megaphone, Trash } from '@phosphor-icons/react';

export default function AnnouncementsPage() {
  const { user } = useAuth();
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({ title: '', content: '', target: 'all', priority: 'normal' });

  const headers = getAuthHeaders();

  const fetchData = async () => {
    try {
      const res = await axios.get(`${API}/announcements`, { headers, withCredentials: true });
      setAnnouncements(res.data);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  const handleCreate = async () => {
    try {
      await axios.post(`${API}/announcements`, form, { headers, withCredentials: true });
      setDialogOpen(false);
      setForm({ title: '', content: '', target: 'all', priority: 'normal' });
      fetchData();
    } catch (err) { console.error(err); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this announcement?')) return;
    try {
      await axios.delete(`${API}/announcements/${id}`, { headers, withCredentials: true });
      fetchData();
    } catch (err) { console.error(err); }
  };

  const priorityColors = {
    high: 'bg-red-100 text-red-800 border-red-200',
    normal: 'bg-zinc-100 text-zinc-800 border-zinc-200',
    low: 'bg-green-100 text-green-800 border-green-200'
  };

  const targetLabels = { all: 'Everyone', teachers: 'Teachers', students: 'Students' };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-6 h-6 border-2 border-[#002FA7] border-t-transparent animate-spin" /></div>;

  return (
    <div data-testid="announcements-page" className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight" style={{ fontFamily: 'Cabinet Grotesk, sans-serif' }}>Announcements</h1>
          <p className="text-sm text-zinc-500 mt-1">{announcements.length} announcements</p>
        </div>
        {(user?.role === 'admin' || user?.role === 'teacher') && (
          <Button onClick={() => { setForm({ title: '', content: '', target: 'all', priority: 'normal' }); setDialogOpen(true); }} className="bg-[#002FA7] hover:bg-[#002585] text-white rounded-none px-6 py-2.5 font-medium" data-testid="add-announcement-button">
            <Plus size={18} className="mr-2" /> New Announcement
          </Button>
        )}
      </div>

      {announcements.length === 0 ? (
        <div className="bg-white border border-black/10 flex flex-col items-center justify-center py-20 text-center">
          <Megaphone size={48} className="text-zinc-200 mb-4" />
          <p className="text-sm text-zinc-400">No announcements yet</p>
        </div>
      ) : (
        <div className="space-y-3">
          {announcements.map((a) => (
            <div key={a.id} className="bg-white border border-black/10 p-6 hover:border-black/20 transition-colors" data-testid={`announcement-${a.id}`}>
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="text-base font-medium">{a.title}</h3>
                    <span className={`border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${priorityColors[a.priority] || priorityColors.normal}`}>
                      {a.priority}
                    </span>
                    <span className="bg-zinc-50 text-zinc-600 border border-zinc-200 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider">
                      {targetLabels[a.target] || a.target}
                    </span>
                  </div>
                  <p className="text-sm text-zinc-600 leading-relaxed">{a.content}</p>
                  <div className="flex items-center gap-4 mt-3">
                    <span className="text-xs text-zinc-400">By {a.created_by}</span>
                    <span className="text-xs text-zinc-400">{a.created_at ? new Date(a.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : ''}</span>
                  </div>
                </div>
                {user?.role === 'admin' && (
                  <button onClick={() => handleDelete(a.id)} className="p-2 text-zinc-300 hover:text-[#FF2A00] transition-colors shrink-0" data-testid={`delete-announcement-${a.id}`}>
                    <Trash size={18} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg rounded-sm border border-black/10 shadow-none" data-testid="announcement-dialog">
          <DialogHeader>
            <DialogTitle style={{ fontFamily: 'Cabinet Grotesk, sans-serif' }}>New Announcement</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Title</Label>
              <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="rounded-none border-black/20" data-testid="announcement-title-input" />
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Content</Label>
              <Textarea value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} rows={4} className="rounded-none border-black/20 resize-none" data-testid="announcement-content-input" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Target</Label>
                <Select value={form.target} onValueChange={(v) => setForm({ ...form, target: v })}>
                  <SelectTrigger className="rounded-none border-black/20" data-testid="announcement-target-select"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Everyone</SelectItem>
                    <SelectItem value="teachers">Teachers</SelectItem>
                    <SelectItem value="students">Students</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Priority</Label>
                <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v })}>
                  <SelectTrigger className="rounded-none border-black/20" data-testid="announcement-priority-select"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="normal">Normal</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} className="rounded-none border-black/20">Cancel</Button>
            <Button onClick={handleCreate} className="bg-[#002FA7] hover:bg-[#002585] text-white rounded-none" data-testid="save-announcement-button">Publish</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
