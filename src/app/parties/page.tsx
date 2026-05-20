'use client';
export const dynamic = 'force-dynamic';

import { useEffect, useState, useCallback } from 'react';
import { PlusCircle, Edit, Trash2, User2, Mail, Phone } from 'lucide-react';
import Modal from '@/components/Modal';
import AppShell from '@/components/AppShell';
import { supabase } from '@/lib/supabase';
import { Party } from '@/lib/types';
import { useApp } from '@/context/AppContext';

const inputStyle = { background: '#f8faff', borderColor: '#e2e8f0', color: '#0f172a' };
const inputCls = "w-full px-4 py-2.5 rounded-xl border text-sm transition-all";
const labelCls = "block text-xs font-semibold uppercase tracking-wider mb-1.5";
const labelStyle = { color: '#64748b' };

type PartyFormData = { name: string; address: string; phone: string; type: 'customer' | 'supplier' };

function PartyForm({ party, onSave, onCancel }: { party: Party | null; onSave: (d: PartyFormData) => void; onCancel: () => void }) {
  const [form, setForm] = useState<PartyFormData>({
    name: party?.name || '', address: party?.address || '', phone: party?.phone || '', type: party?.type || 'customer',
  });
  return (
    <form onSubmit={e => { e.preventDefault(); onSave(form); }} className="space-y-4">
      <div><label className={labelCls} style={labelStyle}>Full Name</label>
        <input type="text" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g. Rahul Sharma" className={inputCls} style={inputStyle} required /></div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className={labelCls} style={labelStyle}>Type</label>
          <select value={form.type} onChange={e => setForm({ ...form, type: e.target.value as 'customer' | 'supplier' })} className={inputCls} style={inputStyle}>
            <option value="customer">Customer</option>
            <option value="supplier">Supplier</option>
          </select></div>
        <div><label className={labelCls} style={labelStyle}>Phone Number</label>
          <input type="tel" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="e.g. 9876543210" className={inputCls} style={inputStyle} required /></div>
      </div>
      <div><label className={labelCls} style={labelStyle}>Address (Optional)</label>
        <input type="text" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} placeholder="e.g. 123 Main St, Mumbai" className={inputCls} style={inputStyle} /></div>
      <div className="flex justify-end gap-3 pt-2">
        <button type="button" onClick={onCancel} className="px-5 py-2 rounded-xl text-sm border hover:bg-slate-50"
          style={{ borderColor: '#e2e8f0', color: '#475569' }}>Cancel</button>
        <button type="submit" className="px-5 py-2 rounded-xl text-sm font-semibold text-white hover:opacity-90 shadow-sm"
          style={{ background: 'linear-gradient(135deg,#7c3aed,#06b6d4)' }}>
          {party ? 'Update Party' : 'Add Party'}
        </button>
      </div>
    </form>
  );
}

const avatarColors = [
  { bg: '#ede9fe', color: '#6d28d9' },
  { bg: '#cffafe', color: '#0e7490' },
  { bg: '#d1fae5', color: '#065f46' },
  { bg: '#fef3c7', color: '#92400e' },
  { bg: '#fee2e2', color: '#991b1b' },
  { bg: '#fce7f3', color: '#9d174d' },
];

function avatarColor(name: string) {
  return avatarColors[name.charCodeAt(0) % avatarColors.length];
}

export default function PartiesPage() {
  const { showNotification } = useApp();
  const [parties, setParties] = useState<Party[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [editingParty, setEditingParty] = useState<Party | null>(null);
  const [partyToDelete, setPartyToDelete] = useState<Party | null>(null);

  const fetchParties = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase.from('parties').select('*').order('name');
    if (error) showNotification('Failed to fetch parties', 'error');
    else setParties(data || []);
    setLoading(false);
  }, [showNotification]);

  useEffect(() => { fetchParties(); }, [fetchParties]);

  const handleSave = async (data: PartyFormData) => {
    try {
      if (editingParty) {
        const { error } = await supabase.from('parties').update(data).eq('id', editingParty.id);
        if (error) throw error;
        showNotification('Party updated!', 'success');
      } else {
        const { error } = await supabase.from('parties').insert(data);
        if (error) throw error;
        showNotification('Party added!', 'success');
      }
      fetchParties();
    } catch (err: any) { console.error(err); showNotification(err?.message || 'Failed.', 'error'); }
    finally { setIsModalOpen(false); setEditingParty(null); }
  };

  const handleDelete = async () => {
    if (!partyToDelete) return;
    try {
      const { error } = await supabase.from('parties').delete().eq('id', partyToDelete.id);
      if (error) throw error;
      showNotification('Party deleted!', 'success');
      fetchParties();
    } catch (err: any) { showNotification(err?.message || 'Failed.', 'error'); }
    finally { setPartyToDelete(null); setIsDeleteModalOpen(false); }
  };

  return (
    <AppShell>
      <div className="p-4 sm:p-6 space-y-4">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold" style={{ color: '#0f172a' }}>Parties</h2>
            <p className="text-sm mt-0.5" style={{ color: '#94a3b8' }}>{parties.length} registered parties</p>
          </div>
          <button onClick={() => { setEditingParty(null); setIsModalOpen(true); }}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white shadow-sm transition-all hover:opacity-90 active:scale-95 w-full sm:w-auto"
            style={{ background: 'linear-gradient(135deg,#7c3aed,#06b6d4)' }}>
            <PlusCircle size={17} /> Add Party
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <div className="w-10 h-10 rounded-full border-4 border-t-transparent animate-spin"
              style={{ borderColor: '#7c3aed', borderTopColor: 'transparent' }} />
          </div>
        ) : parties.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 rounded-2xl border"
            style={{ background: '#fff', borderColor: '#e2e8f0' }}>
            <User2 size={48} className="mb-3" style={{ color: '#cbd5e1' }} />
            <p className="font-semibold" style={{ color: '#475569' }}>No parties yet</p>
            <p className="text-sm mt-1" style={{ color: '#94a3b8' }}>Add your first customer or supplier to get started</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {parties.map(p => {
              const av = avatarColor(p.name);
              return (
                <div key={p.id} className="relative rounded-2xl border p-5 flex flex-col gap-4 transition-all hover:-translate-y-0.5 hover:shadow-md duration-200 shadow-sm"
                  style={{ background: '#fff', borderColor: '#e2e8f0' }}>

                  {/* Type Badge */}
                  <div className="absolute top-4 right-4 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider"
                    style={{ background: p.type === 'supplier' ? '#ffedd5' : '#e0e7ff', color: p.type === 'supplier' ? '#c2410c' : '#4338ca' }}>
                    {p.type}
                  </div>

                  {/* Avatar + name */}
                  <div className="flex items-center gap-3 pr-16">
                    <div className="w-11 h-11 rounded-xl flex-shrink-0 flex items-center justify-center font-bold text-lg"
                      style={{ background: av.bg, color: av.color }}>
                      {p.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-sm truncate" style={{ color: '#0f172a' }}>{p.name}</p>
                      <p className="text-xs" style={{ color: '#94a3b8' }}>
                        Bal: <span className={p.balance < 0 ? 'text-red-500' : p.balance > 0 ? 'text-green-600' : ''}>₹{p.balance}</span>
                      </p>
                    </div>
                  </div>

                  {/* Contact */}
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-xs" style={{ color: '#475569' }}>
                      <Phone size={13} style={{ color: '#94a3b8', flexShrink: 0 }} />
                      <span>{p.phone}</span>
                    </div>
                    {p.address && (
                      <div className="flex items-start gap-2 text-xs" style={{ color: '#475569' }}>
                        <Mail size={13} style={{ color: '#94a3b8', flexShrink: 0, marginTop: '2px' }} />
                        <span className="line-clamp-2 leading-relaxed">{p.address}</span>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-end gap-2 pt-1 border-t" style={{ borderColor: '#f1f5f9' }}>
                    <button onClick={() => { setEditingParty(p); setIsModalOpen(true); }}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium hover:bg-green-50 transition-all"
                      style={{ color: '#16a34a' }}>
                      <Edit size={13} /> Edit
                    </button>
                    <button onClick={() => { setPartyToDelete(p); setIsDeleteModalOpen(true); }}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium hover:bg-red-50 transition-all"
                      style={{ color: '#dc2626' }}>
                      <Trash2 size={13} /> Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <Modal isOpen={isModalOpen} onClose={() => { setIsModalOpen(false); setEditingParty(null); }}
          title={editingParty ? 'Edit Party' : 'Add New Party'}>
          <PartyForm party={editingParty} onSave={handleSave} onCancel={() => { setIsModalOpen(false); setEditingParty(null); }} />
        </Modal>

        <Modal isOpen={isDeleteModalOpen} onClose={() => setIsDeleteModalOpen(false)} title="Delete Party">
          <p className="text-sm mb-5" style={{ color: '#475569' }}>
            Delete <span className="font-semibold text-slate-800">&quot;{partyToDelete?.name}&quot;</span>? This cannot be undone.
          </p>
          <div className="flex justify-end gap-3">
            <button onClick={() => setIsDeleteModalOpen(false)} className="px-5 py-2 rounded-xl text-sm border hover:bg-slate-50"
              style={{ borderColor: '#e2e8f0', color: '#475569' }}>Cancel</button>
            <button onClick={handleDelete} className="px-5 py-2 rounded-xl text-sm font-semibold text-white"
              style={{ background: 'linear-gradient(135deg,#ef4444,#dc2626)' }}>Delete</button>
          </div>
        </Modal>
      </div>
    </AppShell>
  );
}
