'use client';
export const dynamic = 'force-dynamic';

import { useEffect, useState, useCallback } from 'react';
import { ArrowDownRight, ArrowUpRight, Search, Wallet, IndianRupee } from 'lucide-react';
import AppShell from '@/components/AppShell';
import Modal from '@/components/Modal';
import Invoice from '@/components/Invoice';
import { supabase } from '@/lib/supabase';
import { Party, Transaction } from '@/lib/types';
import { useApp } from '@/context/AppContext';

export default function LedgerPage() {
  const { showNotification } = useApp();
  const [parties, setParties] = useState<Party[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Transaction Modal State
  const [selectedParty, setSelectedParty] = useState<Party | null>(null);
  const [historyItems, setHistoryItems] = useState<any[]>([]);
  const [loadingTx, setLoadingTx] = useState(false);
  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [txType, setTxType] = useState<'payment_in' | 'payment_out'>('payment_in');
  const [isTxModalOpen, setIsTxModalOpen] = useState(false);

  // Invoice View State
  const [viewInvoice, setViewInvoice] = useState<any>(null);

  const fetchParties = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase.from('parties').select('*').order('name');
    if (error) showNotification('Failed to fetch ledger balances', 'error');
    else setParties(data || []);
    setLoading(false);
  }, [showNotification]);

  useEffect(() => { fetchParties(); }, [fetchParties]);

  const openLedger = async (party: Party) => {
    setSelectedParty(party);
    setIsTxModalOpen(true);
    setLoadingTx(true);
    const [{ data: txs, error: txErr }, { data: sls, error: slsErr }] = await Promise.all([
      supabase.from('transactions').select('*').eq('party_id', party.id).order('date', { ascending: false }),
      supabase.from('sales').select('*').eq('party_id', party.id).order('created_at', { ascending: false })
    ]);
    
    if (txErr || slsErr) showNotification('Failed to fetch history', 'error');
    else {
      const combined = [
        ...(txs || []).map(t => ({ id: t.id, date: t.date, type: t.type, amount: t.amount, label: t.type === 'payment_in' ? 'Payment Received' : 'Payment Given', sub: t.notes })),
        ...(sls || []).map(s => ({ id: s.id, date: s.created_at, type: 'sale', amount: s.total_amount, label: `Invoice: ${s.invoice_no}`, sub: `${s.payment_method} - ${s.status}`, rawSale: s }))
      ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      setHistoryItems(combined);
    }
    setLoadingTx(false);
  };

  const handleTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedParty || !amount) return;
    
    const numAmount = Number(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      showNotification('Please enter a valid amount', 'error');
      return;
    }

    try {
      const { error: txErr } = await supabase.from('transactions').insert({
        party_id: selectedParty.id,
        amount: numAmount,
        type: txType,
        notes: notes
      });
      if (txErr) throw txErr;

      const balanceChange = txType === 'payment_in' ? -numAmount : numAmount;
      const newBalance = Number(selectedParty.balance) + balanceChange;
      
      const { error: updateErr } = await supabase.from('parties').update({ balance: newBalance }).eq('id', selectedParty.id);
      if (updateErr) throw updateErr;

      showNotification(`Transaction recorded! Balance updated.`, 'success');
      setAmount(''); setNotes('');
      fetchParties();
      openLedger({ ...selectedParty, balance: newBalance });
    } catch (err: any) {
      showNotification(err?.message || 'Failed to record transaction', 'error');
    }
  };

  const handleMarkAsPaid = async () => {
    if (!selectedParty || Number(selectedParty.balance) <= 0) return;
    const balance = Number(selectedParty.balance);
    try {
      // Record a payment_in transaction for the full balance
      await supabase.from('transactions').insert({
        party_id: selectedParty.id, amount: balance, type: 'payment_in', notes: 'Full settlement — Marked as Paid'
      });
      // Zero out the balance
      await supabase.from('parties').update({ balance: 0 }).eq('id', selectedParty.id);
      showNotification(`✅ ₹${balance} marked as paid for ${selectedParty.name}!`, 'success');
      fetchParties();
      openLedger({ ...selectedParty, balance: 0 });
    } catch (err: any) {
      showNotification(err?.message || 'Failed to mark as paid', 'error');
    }
  };

  const openInvoiceViewer = async (item: any) => {
    if (item.type !== 'sale' || !item.rawSale) return;
    setLoadingTx(true);
    try {
      const { data: itemsData, error } = await supabase.from('sale_items').select('quantity, price, products(id, name)').eq('sale_id', item.id);
      if (error) throw error;
      
      const cart = (itemsData || []).map((i: any) => ({
        id: i.products?.id || 'unknown',
        name: i.products?.name || 'Unknown Item',
        price: i.price,
        qty: i.quantity,
        quantity: 999
      }));
      
      const s = item.rawSale;
      setViewInvoice({
        cart,
        subtotal: Number(s.total_amount) - Number(s.tax_amount) + Number(s.discount),
        discount: Number(s.discount),
        taxRate: 0, // Not stored directly, but we have taxAmount
        taxAmount: Number(s.tax_amount),
        total: Number(s.total_amount),
        paymentMethod: s.payment_method,
        invoiceNo: s.invoice_no,
        status: s.status,
        date: s.created_at
      });
    } catch (err: any) {
      showNotification('Failed to load invoice details', 'error');
    } finally {
      setLoadingTx(false);
    }
  };

  const totalOwedToUs = parties.filter(p => p.balance > 0).reduce((acc, p) => acc + Number(p.balance), 0);
  const totalWeOwe = parties.filter(p => p.balance < 0).reduce((acc, p) => acc + Math.abs(Number(p.balance)), 0);
  const filteredParties = parties.filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()));

  return (
    <AppShell>
      <div className="p-4 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-800">Ledger / Khata</h2>
            <p className="text-sm text-slate-500">Manage balances and record payments</p>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-green-50 border border-green-200 rounded-2xl p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-green-600 uppercase tracking-wider">You Will Get</p>
              <h3 className="text-xl sm:text-2xl font-black text-green-700 mt-1">₹{totalOwedToUs.toFixed(2)}</h3>
            </div>
            <div className="w-12 h-12 bg-green-200 text-green-700 rounded-full flex items-center justify-center flex-shrink-0">
              <ArrowDownRight size={24} />
            </div>
          </div>
          <div className="bg-red-50 border border-red-200 rounded-2xl p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-red-600 uppercase tracking-wider">You Will Give</p>
              <h3 className="text-xl sm:text-2xl font-black text-red-700 mt-1">₹{totalWeOwe.toFixed(2)}</h3>
            </div>
            <div className="w-12 h-12 bg-red-200 text-red-700 rounded-full flex items-center justify-center flex-shrink-0">
              <ArrowUpRight size={24} />
            </div>
          </div>
        </div>

        {/* Search & List */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input type="text" placeholder="Search parties..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-violet-400 focus:ring-1 focus:ring-violet-400" />
            </div>
          </div>
          
          <div className="divide-y divide-slate-100">
            {loading ? (
              <div className="p-8 text-center text-slate-400">Loading ledger...</div>
            ) : filteredParties.length === 0 ? (
              <div className="p-8 text-center text-slate-400">No parties found.</div>
            ) : filteredParties.map(p => (
              <div key={p.id} className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
                <div className="flex-1 cursor-pointer" onClick={() => openLedger(p)}>
                  <h4 className="font-bold text-slate-800">{p.name}</h4>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md" 
                    style={{ background: p.type === 'supplier' ? '#ffedd5' : '#e0e7ff', color: p.type === 'supplier' ? '#c2410c' : '#4338ca' }}>
                    {p.type}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  {Number(p.balance) > 0 && (
                    <button onClick={async (e) => { e.stopPropagation();
                      await supabase.from('transactions').insert({ party_id: p.id, amount: Number(p.balance), type: 'payment_in', notes: 'Quick settlement' });
                      await supabase.from('parties').update({ balance: 0 }).eq('id', p.id);
                      showNotification(`✅ ${p.name} marked as paid!`, 'success');
                      fetchParties();
                    }}
                    className="px-3 py-1 rounded-lg text-xs font-bold text-white hover:opacity-90"
                    style={{ background: '#16a34a' }}>Mark Paid</button>
                  )}
                  <div className="text-right cursor-pointer" onClick={() => openLedger(p)}>
                    <p className="text-xs text-slate-500 mb-0.5">Balance</p>
                    <p className={`font-bold ${Number(p.balance) > 0 ? 'text-green-600' : Number(p.balance) < 0 ? 'text-red-600' : 'text-slate-600'}`}>
                      {Number(p.balance) === 0 ? 'Settled' : Number(p.balance) > 0 ? `+₹${p.balance}` : `-₹${Math.abs(Number(p.balance))}`}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Transaction Modal */}
        <Modal isOpen={isTxModalOpen} onClose={() => setIsTxModalOpen(false)} title={`Ledger: ${selectedParty?.name}`}>
          <div className="flex flex-col h-[70vh]">
            
            {/* Balance Header with Mark as Paid */}
            <div className={`p-4 rounded-xl border mb-4 flex justify-between items-center ${Number(selectedParty?.balance) >= 0 ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
              <div>
                <span className="font-bold text-slate-700">Current Balance</span>
                <p className={`text-xl font-black mt-0.5 ${Number(selectedParty?.balance) >= 0 ? 'text-green-700' : 'text-red-700'}`}>
                  {Number(selectedParty?.balance) >= 0 ? `₹${selectedParty?.balance} (To Get)` : `₹${Math.abs(Number(selectedParty?.balance || 0))} (To Give)`}
                </p>
              </div>
              {Number(selectedParty?.balance) > 0 && (
                <button onClick={handleMarkAsPaid}
                  className="px-4 py-2 rounded-xl text-sm font-bold text-white shadow hover:opacity-90 transition-all"
                  style={{ background: 'linear-gradient(135deg,#16a34a,#22c55e)' }}>
                  ✅ Mark as Paid
                </button>
              )}
            </div>

            {/* Transaction Form */}
            <form onSubmit={handleTransaction} className="flex flex-wrap gap-2 mb-6">
              <select value={txType} onChange={e => setTxType(e.target.value as any)} className="px-3 py-2 border rounded-xl bg-white text-sm font-semibold outline-none focus:border-violet-400 flex-shrink-0">
                <option value="payment_in">Payment In</option>
                <option value="payment_out">Payment Out</option>
              </select>
              <input type="number" value={amount} onChange={e => setAmount(e.target.value)} placeholder="Amount (₹)" className="flex-1 min-w-[100px] px-3 py-2 border rounded-xl bg-slate-50 text-sm outline-none focus:border-violet-400" required />
              <input type="text" value={notes} onChange={e => setNotes(e.target.value)} placeholder="Notes..." className="flex-1 min-w-[120px] px-3 py-2 border rounded-xl bg-slate-50 text-sm outline-none focus:border-violet-400" />
              <button type="submit" className="px-4 py-2 bg-slate-900 text-white rounded-xl text-sm font-bold hover:bg-slate-800 transition-all flex-shrink-0">Record</button>
            </form>

            {/* Transaction History */}
            <h4 className="font-bold text-sm text-slate-500 uppercase tracking-wider mb-2">History (Invoices & Payments)</h4>
            <div className="flex-1 overflow-y-auto border border-slate-100 rounded-xl">
              {loadingTx ? (
                <div className="p-4 text-center text-sm text-slate-400">Loading...</div>
              ) : historyItems.length === 0 ? (
                <div className="p-4 text-center text-sm text-slate-400">No history recorded yet.</div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {historyItems.map(item => (
                    <div 
                      key={item.id} 
                      onClick={() => openInvoiceViewer(item)}
                      className={`p-3 flex justify-between items-center transition-colors ${item.type === 'sale' ? 'cursor-pointer hover:bg-slate-50 hover:bg-blue-50' : 'hover:bg-slate-50'}`}
                    >
                      <div>
                        <p className="text-xs text-slate-400 mb-0.5">{new Date(item.date).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
                        <p className="text-sm font-semibold text-slate-700">{item.label}</p>
                        {item.sub && <p className="text-xs text-slate-500 mt-0.5">{item.sub}</p>}
                      </div>
                      <div className={`font-bold ${item.type === 'sale' ? 'text-blue-600' : item.type === 'payment_in' ? 'text-green-600' : 'text-red-600'}`}>
                        {item.type === 'payment_in' ? '+' : item.type === 'payment_out' ? '-' : ''}₹{item.amount.toFixed(2)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </Modal>

        {/* Invoice Viewer Modal */}
        <Modal isOpen={!!viewInvoice} onClose={() => setViewInvoice(null)} title={`View Invoice`} maxWidth="max-w-4xl">
          {viewInvoice && (
            <div className="-mx-6 px-6">
              <Invoice 
                cart={viewInvoice.cart}
                subtotal={viewInvoice.subtotal}
                discount={viewInvoice.discount}
                taxRate={viewInvoice.taxRate}
                taxAmount={viewInvoice.taxAmount}
                total={viewInvoice.total}
                paymentMethod={viewInvoice.paymentMethod}
                invoiceNo={viewInvoice.invoiceNo}
                customer={selectedParty || undefined}
                status={viewInvoice.status}
                date={viewInvoice.date}
                onClose={() => setViewInvoice(null)}
              />
            </div>
          )}
        </Modal>

      </div>
    </AppShell>
  );
}
