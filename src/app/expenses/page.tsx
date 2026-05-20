'use client';
export const dynamic = 'force-dynamic';

import { useEffect, useState, useCallback } from 'react';
import { PlusCircle, Trash2, TrendingDown, IndianRupee } from 'lucide-react';
import AppShell from '@/components/AppShell';
import Modal from '@/components/Modal';
import { supabase } from '@/lib/supabase';
import { useApp } from '@/context/AppContext';

const CATEGORIES = ['Rent', 'Staff Salary', 'Pots & Planters', 'Soil & Compost', 'Seeds & Plants', 'Fertilizer', 'Electricity', 'Transport', 'Maintenance', 'Other'];

const inputCls = "w-full px-4 py-2.5 rounded-xl border text-sm transition-all outline-none";
const inputStyle = { background: '#f8faff', borderColor: '#e2e8f0', color: '#0f172a' };
const labelCls = "block text-xs font-semibold uppercase tracking-wider mb-1.5";
const labelStyle = { color: '#64748b' };

type Expense = { id: string; category: string; amount: number; date: string; notes: string; };

export default function ExpensesPage() {
  const { showNotification } = useApp();
  const [expenses, setExpenses]   = useState<Expense[]>([]);
  const [loading, setLoading]     = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [filterMonth, setFilterMonth] = useState(() => new Date().toISOString().slice(0, 7));

  const [form, setForm] = useState({ category: '', amount: '', date: new Date().toISOString().split('T')[0], notes: '' });

  const fetch = useCallback(async () => {
    setLoading(true);
    const start = `${filterMonth}-01T00:00:00`;
    const end   = `${filterMonth}-31T23:59:59`;
    const { data, error } = await supabase.from('expenses').select('*')
      .gte('date', start).lte('date', end).order('date', { ascending: false });
    if (error) showNotification('Failed to load expenses', 'error');
    else setExpenses(data || []);
    setLoading(false);
  }, [filterMonth, showNotification]);

  useEffect(() => { fetch(); }, [fetch]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.category || !form.amount) return;
    const { error } = await supabase.from('expenses').insert({
      category: form.category,
      amount: Number(form.amount),
      date: form.date,
      notes: form.notes,
    });
    if (error) { showNotification('Failed to save expense', 'error'); return; }
    showNotification('Expense recorded!', 'success');
    setIsModalOpen(false);
    setForm({ category: '', amount: '', date: new Date().toISOString().split('T')[0], notes: '' });
    fetch();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this expense?')) return;
    await supabase.from('expenses').delete().eq('id', id);
    showNotification('Deleted', 'success');
    fetch();
  };

  const totalExpenses = expenses.reduce((a, e) => a + e.amount, 0);
  const byCategory   = CATEGORIES.map(c => ({
    cat: c,
    total: expenses.filter(e => e.category === c).reduce((a, ex) => a + ex.amount, 0)
  })).filter(c => c.total > 0).sort((a, b) => b.total - a.total);

  const fmt = (v: number) => `₹${v.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;

  return (
    <AppShell>
      <div className="p-4 sm:p-6 space-y-5">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold" style={{ color: '#0f172a' }}>Expense Tracker</h2>
            <p className="text-sm mt-0.5" style={{ color: '#94a3b8' }}>Track daily costs and monitor spending</p>
          </div>
          <div className="flex gap-2 items-center">
            <input type="month" value={filterMonth} onChange={e => setFilterMonth(e.target.value)}
              className="px-3 py-2 rounded-xl border text-sm outline-none flex-1 sm:flex-none" style={inputStyle} />
            <button onClick={() => setIsModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white shadow-sm hover:opacity-90 transition-all whitespace-nowrap"
              style={{ background: 'linear-gradient(135deg,#ef4444,#dc2626)' }}>
              <PlusCircle size={16} /> Add Expense
            </button>
          </div>
        </div>

        {/* Summary cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          <div className="rounded-2xl border p-5 shadow-sm" style={{ background: 'var(--bg-card)', borderColor: 'var(--border)' }}>
            <p className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: '#94a3b8' }}>Total Expenses</p>
            <p className="text-3xl font-extrabold" style={{ color: '#ef4444' }}>{fmt(totalExpenses)}</p>
            <p className="text-xs mt-1" style={{ color: '#94a3b8' }}>This month</p>
          </div>
          <div className="rounded-2xl border p-5 shadow-sm" style={{ background: 'var(--bg-card)', borderColor: 'var(--border)' }}>
            <p className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: '#94a3b8' }}>Entries</p>
            <p className="text-3xl font-extrabold" style={{ color: '#0f172a' }}>{expenses.length}</p>
            <p className="text-xs mt-1" style={{ color: '#94a3b8' }}>Recorded expenses</p>
          </div>
          <div className="rounded-2xl border p-5 shadow-sm" style={{ background: 'var(--bg-card)', borderColor: 'var(--border)' }}>
            <p className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: '#94a3b8' }}>Top Category</p>
            <p className="text-xl font-extrabold" style={{ color: '#0f172a' }}>{byCategory[0]?.cat || '—'}</p>
            <p className="text-xs mt-1" style={{ color: '#94a3b8' }}>{byCategory[0] ? fmt(byCategory[0].total) : 'No expenses yet'}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Category breakdown */}
          <div className="rounded-2xl border p-5 shadow-sm" style={{ background: 'var(--bg-card)', borderColor: 'var(--border)' }}>
            <h3 className="font-semibold mb-4" style={{ color: '#0f172a' }}>By Category</h3>
            {byCategory.length > 0 ? (
              <div className="space-y-3">
                {byCategory.map(c => (
                  <div key={c.cat}>
                    <div className="flex justify-between text-sm mb-1">
                      <span style={{ color: '#334155' }}>{c.cat}</span>
                      <span className="font-semibold" style={{ color: '#ef4444' }}>{fmt(c.total)}</span>
                    </div>
                    <div className="h-1.5 rounded-full overflow-hidden" style={{ background: '#fee2e2' }}>
                      <div className="h-full rounded-full" style={{ background: '#ef4444', width: `${Math.min(100, (c.total / totalExpenses) * 100)}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-center py-8" style={{ color: '#94a3b8' }}>No expenses this month</p>
            )}
          </div>

          {/* Expense list */}
          <div className="lg:col-span-2 rounded-2xl border shadow-sm" style={{ background: 'var(--bg-card)', borderColor: 'var(--border)' }}>
            <div className="px-5 py-4 border-b" style={{ borderColor: 'var(--border)' }}>
              <h3 className="font-semibold" style={{ color: '#0f172a' }}>All Expenses</h3>
            </div>
            {loading ? (
              <div className="p-8 text-center text-sm" style={{ color: '#94a3b8' }}>Loading…</div>
            ) : expenses.length === 0 ? (
              <div className="p-12 text-center">
                <TrendingDown size={36} className="mx-auto mb-2" style={{ color: '#cbd5e1' }} />
                <p className="text-sm" style={{ color: '#94a3b8' }}>No expenses recorded this month</p>
              </div>
            ) : (
              <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
                {expenses.map(ex => (
                  <div key={ex.id} className="flex items-center justify-between px-5 py-3.5">
                    <div>
                      <p className="text-sm font-semibold" style={{ color: '#0f172a' }}>{ex.category}</p>
                      {ex.notes && <p className="text-xs mt-0.5" style={{ color: '#94a3b8' }}>{ex.notes}</p>}
                      <p className="text-xs mt-0.5" style={{ color: '#94a3b8' }}>
                        {new Date(ex.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-bold" style={{ color: '#ef4444' }}>{fmt(ex.amount)}</span>
                      <button onClick={() => handleDelete(ex.id)} className="p-1.5 rounded-lg hover:bg-red-50 transition-all">
                        <Trash2 size={14} style={{ color: '#ef4444' }} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Add Expense Modal */}
        <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Add Expense">
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className={labelCls} style={labelStyle}>Category</label>
              <select value={form.category} onChange={e => setForm(p => ({ ...p, category: e.target.value }))}
                className={inputCls} style={inputStyle} required>
                <option value="" disabled>Select category...</option>
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls} style={labelStyle}>Amount (₹)</label>
                <input type="number" value={form.amount} onChange={e => setForm(p => ({ ...p, amount: e.target.value }))}
                  placeholder="e.g. 500" className={inputCls} style={inputStyle} required />
              </div>
              <div>
                <label className={labelCls} style={labelStyle}>Date</label>
                <input type="date" value={form.date} onChange={e => setForm(p => ({ ...p, date: e.target.value }))}
                  className={inputCls} style={inputStyle} required />
              </div>
            </div>
            <div>
              <label className={labelCls} style={labelStyle}>Notes (optional)</label>
              <input type="text" value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))}
                placeholder="e.g. Paid to supplier" className={inputCls} style={inputStyle} />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setIsModalOpen(false)}
                className="px-5 py-2 rounded-xl text-sm border hover:bg-slate-50" style={{ borderColor: '#e2e8f0', color: '#475569' }}>Cancel</button>
              <button type="submit"
                className="px-5 py-2 rounded-xl text-sm font-semibold text-white hover:opacity-90 shadow-sm"
                style={{ background: 'linear-gradient(135deg,#ef4444,#dc2626)' }}>Save Expense</button>
            </div>
          </form>
        </Modal>
      </div>
    </AppShell>
  );
}
