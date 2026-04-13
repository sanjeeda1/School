import { useState, useEffect } from 'react';
import axios from 'axios';
import { getAuthHeaders, API, useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Plus, CurrencyDollar, Trash, CreditCard } from '@phosphor-icons/react';

export default function FeesPage() {
  const { user } = useAuth();
  const [fees, setFees] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [payDialogOpen, setPayDialogOpen] = useState(false);
  const [selectedFee, setSelectedFee] = useState(null);
  const [form, setForm] = useState({ student_id: '', fee_type: 'tuition', amount: '', due_date: '', description: '' });
  const [payForm, setPayForm] = useState({ amount_paid: '', payment_method: 'cash' });

  const headers = getAuthHeaders();

  const fetchData = async () => {
    try {
      const [fRes, sRes] = await Promise.all([
        axios.get(`${API}/fees`, { headers, withCredentials: true }),
        axios.get(`${API}/students`, { headers, withCredentials: true }).catch(() => ({ data: [] }))
      ]);
      setFees(fRes.data);
      setStudents(sRes.data);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  const getStudentName = (sid) => students.find(s => s.id === sid)?.name || sid;

  const statusBadge = (status) => {
    const m = {
      paid: 'bg-green-100 text-green-800 border-green-200',
      pending: 'bg-red-100 text-red-800 border-red-200',
      partial: 'bg-yellow-100 text-yellow-800 border-yellow-200'
    };
    return m[status] || m.pending;
  };

  const handleCreate = async () => {
    try {
      await axios.post(`${API}/fees`, { ...form, amount: parseFloat(form.amount) }, { headers, withCredentials: true });
      setDialogOpen(false);
      fetchData();
    } catch (err) { console.error(err); }
  };

  const handlePay = async () => {
    if (!selectedFee) return;
    try {
      await axios.post(`${API}/fees/${selectedFee.id}/pay`, { amount_paid: parseFloat(payForm.amount_paid), payment_method: payForm.payment_method }, { headers, withCredentials: true });
      setPayDialogOpen(false);
      fetchData();
    } catch (err) { console.error(err); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this fee record?')) return;
    try {
      await axios.delete(`${API}/fees/${id}`, { headers, withCredentials: true });
      fetchData();
    } catch (err) { console.error(err); }
  };

  const totalAmount = fees.reduce((s, f) => s + (f.amount || 0), 0);
  const totalPaid = fees.reduce((s, f) => s + (f.amount_paid || 0), 0);
  const totalPending = totalAmount - totalPaid;

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-6 h-6 border-2 border-[#002FA7] border-t-transparent animate-spin" /></div>;

  return (
    <div data-testid="fees-page" className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight" style={{ fontFamily: 'Cabinet Grotesk, sans-serif' }}>Fees</h1>
          <p className="text-sm text-zinc-500 mt-1">Manage student fee records and payments</p>
        </div>
        {user?.role === 'admin' && (
          <Button onClick={() => { setForm({ student_id: '', fee_type: 'tuition', amount: '', due_date: '', description: '' }); setDialogOpen(true); }} className="bg-[#002FA7] hover:bg-[#002585] text-white rounded-none px-6 py-2.5 font-medium" data-testid="add-fee-button">
            <Plus size={18} className="mr-2" /> Add Fee
          </Button>
        )}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-black/10 p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500 mb-1">Total Fees</p>
          <p className="text-2xl font-bold tabular-nums" style={{ fontFamily: 'Cabinet Grotesk, sans-serif' }}>${totalAmount.toLocaleString()}</p>
        </div>
        <div className="bg-white border border-black/10 p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500 mb-1">Collected</p>
          <p className="text-2xl font-bold tabular-nums text-[#00C853]" style={{ fontFamily: 'Cabinet Grotesk, sans-serif' }}>${totalPaid.toLocaleString()}</p>
        </div>
        <div className="bg-white border border-black/10 p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500 mb-1">Pending</p>
          <p className="text-2xl font-bold tabular-nums text-[#FF2A00]" style={{ fontFamily: 'Cabinet Grotesk, sans-serif' }}>${totalPending.toLocaleString()}</p>
        </div>
      </div>

      <div className="bg-white border border-black/10 overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="border-b border-black/10">
              <TableHead className="text-xs font-semibold uppercase tracking-[0.15em] text-zinc-500">Student</TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-[0.15em] text-zinc-500">Type</TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-[0.15em] text-zinc-500 text-right">Amount</TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-[0.15em] text-zinc-500 text-right">Paid</TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-[0.15em] text-zinc-500">Due Date</TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-[0.15em] text-zinc-500 text-center">Status</TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-[0.15em] text-zinc-500 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {fees.length === 0 ? (
              <TableRow><TableCell colSpan={7} className="text-center py-12 text-zinc-400">No fee records</TableCell></TableRow>
            ) : (
              fees.map((f) => (
                <TableRow key={f.id} className="border-b border-black/5 hover:bg-zinc-50/50 transition-colors">
                  <TableCell className="font-medium">{getStudentName(f.student_id)}</TableCell>
                  <TableCell className="text-sm capitalize">{f.fee_type}</TableCell>
                  <TableCell className="text-sm text-right tabular-nums font-medium">${(f.amount || 0).toLocaleString()}</TableCell>
                  <TableCell className="text-sm text-right tabular-nums">${(f.amount_paid || 0).toLocaleString()}</TableCell>
                  <TableCell className="text-sm text-zinc-600">{f.due_date || '—'}</TableCell>
                  <TableCell className="text-center">
                    <span className={`inline-block border px-2 py-0.5 text-xs font-semibold uppercase tracking-wider ${statusBadge(f.status)}`}>
                      {f.status}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      {user?.role === 'admin' && f.status !== 'paid' && (
                        <button onClick={() => { setSelectedFee(f); setPayForm({ amount_paid: String(f.amount - (f.amount_paid || 0)), payment_method: 'cash' }); setPayDialogOpen(true); }} className="p-2 text-zinc-400 hover:text-[#00C853] transition-colors" data-testid={`pay-fee-${f.id}`}>
                          <CreditCard size={16} />
                        </button>
                      )}
                      {user?.role === 'admin' && (
                        <button onClick={() => handleDelete(f.id)} className="p-2 text-zinc-400 hover:text-[#FF2A00] transition-colors" data-testid={`delete-fee-${f.id}`}>
                          <Trash size={16} />
                        </button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Create Fee Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg rounded-sm border border-black/10 shadow-none" data-testid="fee-dialog">
          <DialogHeader>
            <DialogTitle style={{ fontFamily: 'Cabinet Grotesk, sans-serif' }}>Add Fee</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Student</Label>
                <Select value={form.student_id} onValueChange={(v) => setForm({ ...form, student_id: v })}>
                  <SelectTrigger className="rounded-none border-black/20" data-testid="fee-student-select"><SelectValue placeholder="Select student" /></SelectTrigger>
                  <SelectContent>
                    {students.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Fee Type</Label>
                <Select value={form.fee_type} onValueChange={(v) => setForm({ ...form, fee_type: v })}>
                  <SelectTrigger className="rounded-none border-black/20" data-testid="fee-type-select"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="tuition">Tuition</SelectItem>
                    <SelectItem value="transport">Transport</SelectItem>
                    <SelectItem value="library">Library</SelectItem>
                    <SelectItem value="lab">Lab</SelectItem>
                    <SelectItem value="exam">Exam</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Amount</Label>
                <Input value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} type="number" className="rounded-none border-black/20" data-testid="fee-amount-input" />
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Due Date</Label>
                <Input value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} type="date" className="rounded-none border-black/20" data-testid="fee-due-date-input" />
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Description</Label>
              <Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="rounded-none border-black/20" data-testid="fee-description-input" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} className="rounded-none border-black/20">Cancel</Button>
            <Button onClick={handleCreate} className="bg-[#002FA7] hover:bg-[#002585] text-white rounded-none" data-testid="save-fee-button">Create Fee</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Pay Fee Dialog */}
      <Dialog open={payDialogOpen} onOpenChange={setPayDialogOpen}>
        <DialogContent className="sm:max-w-sm rounded-sm border border-black/10 shadow-none" data-testid="pay-fee-dialog">
          <DialogHeader>
            <DialogTitle style={{ fontFamily: 'Cabinet Grotesk, sans-serif' }}>Record Payment</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Amount</Label>
              <Input value={payForm.amount_paid} onChange={(e) => setPayForm({ ...payForm, amount_paid: e.target.value })} type="number" className="rounded-none border-black/20" data-testid="pay-amount-input" />
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Payment Method</Label>
              <Select value={payForm.payment_method} onValueChange={(v) => setPayForm({ ...payForm, payment_method: v })}>
                <SelectTrigger className="rounded-none border-black/20" data-testid="pay-method-select"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">Cash</SelectItem>
                  <SelectItem value="card">Card</SelectItem>
                  <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                  <SelectItem value="check">Check</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPayDialogOpen(false)} className="rounded-none border-black/20">Cancel</Button>
            <Button onClick={handlePay} className="bg-[#00C853] hover:bg-[#00a844] text-white rounded-none" data-testid="confirm-payment-button">Confirm Payment</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
