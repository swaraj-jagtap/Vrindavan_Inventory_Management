'use client';
export const dynamic = 'force-dynamic';

import { useEffect, useState, useCallback, useRef } from 'react';
import { Search, PlusCircle, Trash2, FileText, ShoppingCart, UserPlus, X, ChevronDown, Download, Package } from 'lucide-react';
import Modal from '@/components/Modal';
import AppShell from '@/components/AppShell';
import { supabase } from '@/lib/supabase';
import { Product, Party, CartItem } from '@/lib/types';
import { useApp } from '@/context/AppContext';
import Invoice from '@/components/Invoice';

const inputStyle = { background: '#f8faff', borderColor: '#e2e8f0', color: '#0f172a' };
const inputCls = "w-full px-4 py-2.5 rounded-xl border text-sm transition-all";
const labelCls = "block text-xs font-semibold uppercase tracking-wider mb-1.5 text-slate-500";
/* ─── Quick Add Customer form ───────────────────────────────── */
function QuickAddCustomer({ onSave, onCancel }: { onSave: (c: Party) => void; onCancel: () => void }) {
  const [form, setForm] = useState({ name: '', phone: '', address: '' });
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setErr('');
    try {
      const { data, error } = await supabase.from('parties').insert({ ...form, type: 'customer' }).select().single();
      if (error) throw error;
      onSave(data as Party);
    } catch (e: any) {
      setErr(e?.message || 'Failed to add customer');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border p-5 mt-3" style={{ background: '#faf5ff', borderColor: '#ddd6fe' }}>
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm font-semibold" style={{ color: '#6d28d9' }}>New Customer</p>
        <button onClick={onCancel} className="p-1 rounded-lg hover:bg-violet-100 transition-all" style={{ color: '#94a3b8' }}>
          <X size={16} />
        </button>
      </div>
      <form onSubmit={handleSubmit} className="space-y-3">
        <input type="text" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
          placeholder="Full name" className={inputCls} style={inputStyle} required />
        <input type="tel" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })}
          placeholder="Phone number" className={inputCls} style={inputStyle} required />
        <input type="text" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })}
          placeholder="Address (Optional)" className={inputCls} style={inputStyle} />
        {err && <p className="text-xs text-red-500">{err}</p>}
        <button type="submit" disabled={loading}
          className="w-full py-2 rounded-xl text-sm font-semibold text-white disabled:opacity-60"
          style={{ background: 'linear-gradient(135deg,#7c3aed,#06b6d4)' }}>
          {loading ? 'Adding…' : 'Add & Select Customer'}
        </button>
      </form>
    </div>
  );
}

/* ─── Main Billing Page ─────────────────────────────────────── */
export default function BillingPage() {
  const { showNotification } = useApp();
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Party[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState('');
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);
  const [showAddCustomer, setShowAddCustomer] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [loading, setLoading] = useState(true);

  const [discount, setDiscount] = useState<number>(0);
  const [taxRate, setTaxRate] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<string>('Cash');
  const [status, setStatus] = useState<string>('Paid');
  const [lastInvoice, setLastInvoice] = useState<any>(null);
  const [showCart, setShowCart] = useState(false); // Mobile cart toggle

  // Barcode scanner buffer
  const barcodeBuffer = useRef('');
  const barcodeTimeout = useRef<NodeJS.Timeout | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    const [{ data: prods }, { data: custs }] = await Promise.all([
      supabase.from('products').select('*').order('name'),
      supabase.from('parties').select('*').eq('type', 'customer').order('name'),
    ]);
    setProducts(prods || []);
    setCustomers(custs || []);
    setLoading(false);
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Barcode Scanner Listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if typing in an input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) {
        return;
      }

      if (barcodeTimeout.current) clearTimeout(barcodeTimeout.current);

      if (e.key === 'Enter') {
        if (barcodeBuffer.current.length > 3) {
          const sku = barcodeBuffer.current;
          const product = products.find(p => p.sku === sku || p.id === sku);
          if (product) {
            addToCart(product);
          } else {
            showNotification(`Product with SKU ${sku} not found`, 'error');
          }
        }
        barcodeBuffer.current = '';
      } else if (e.key.length === 1) {
        barcodeBuffer.current += e.key;
      }

      // Reset buffer if typing is too slow (not a scanner)
      barcodeTimeout.current = setTimeout(() => {
        barcodeBuffer.current = '';
      }, 100);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (barcodeTimeout.current) clearTimeout(barcodeTimeout.current);
    };
  }, [products, cart]); // Add dependencies so it gets the latest cart/products

  const allCategories = ['All', ...new Set(products.map(p => p.category))];

  const addToCart = (product: Product) => {
    if (product.quantity === 0) { showNotification('Out of stock!', 'error'); return; }
    const existing = cart.find(i => i.id === product.id);
    if (existing) {
      if (existing.qty < product.quantity) setCart(cart.map(i => i.id === product.id ? { ...i, qty: i.qty + 1 } : i));
      else showNotification('Max stock reached!', 'error');
    } else {
      setCart([...cart, { ...product, qty: 1 }]);
    }
  };

  const removeFromCart = (id: string) => setCart(cart.filter(i => i.id !== id));

  const updateQty = (id: string, qty: number) => {
    const prod = products.find(p => p.id === id);
    if (!prod) return;
    if (qty <= 0) removeFromCart(id);
    else if (qty <= prod.quantity) setCart(cart.map(i => i.id === id ? { ...i, qty } : i));
    else showNotification('Exceeds available stock!', 'error');
  };

  const subtotal = cart.reduce((acc, i) => acc + i.price * i.qty, 0);
  const taxAmount = (subtotal - discount) * (taxRate / 100);
  const total = subtotal - discount + taxAmount;

  const filteredProducts = products
    .filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()))
    .filter(p => selectedCategory === 'All' || p.category === selectedCategory);

  const handleFinalizeSale = async () => {
    if (!cart.length) { showNotification('Cart is empty!', 'error'); return; }
    if (!selectedCustomer) { showNotification('Please select a customer!', 'error'); return; }
    try {
      // Generate sequential invoice number starting from 1000
      let nextInvoiceNumber = 1000;
      const { data: lastSale } = await supabase
        .from('sales')
        .select('invoice_no')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (lastSale && lastSale.invoice_no && lastSale.invoice_no.startsWith('INV-')) {
        const lastNum = parseInt(lastSale.invoice_no.replace('INV-', ''), 10);
        // Ignore the old 6-digit random invoice numbers so we hard reset to 1000
        if (!isNaN(lastNum) && lastNum >= 1000 && lastNum < 500000) {
          nextInvoiceNumber = lastNum + 1;
        }
      }
      const invoiceNo = `INV-${nextInvoiceNumber}`;
      const { data: saleData, error: se } = await supabase.from('sales')
        .insert({
          party_id: selectedCustomer,
          total_amount: total,
          invoice_no: invoiceNo,
          tax_amount: taxAmount,
          discount: discount,
          payment_method: paymentMethod,
          status: status
        }).select().single();
      if (se) throw se;
      const { error: ie } = await supabase.from('sale_items').insert(
        cart.map(i => ({ sale_id: saleData.id, product_id: i.id, quantity: i.qty, price: i.price }))
      );
      if (ie) throw ie;
      for (const i of cart) await supabase.from('products').update({ quantity: i.quantity - i.qty }).eq('id', i.id);

      // Auto-update party balance if unpaid
      if (status === 'Unpaid (Udhaar)') {
        const { data: pData } = await supabase.from('parties').select('balance').eq('id', selectedCustomer).single();
        if (pData) {
          await supabase.from('parties').update({ balance: Number(pData.balance) + total }).eq('id', selectedCustomer);
        }
      }

      setLastInvoice({
        cart: [...cart], subtotal, discount, taxRate, taxAmount, total, paymentMethod, invoiceNo, status
      });
      showNotification('Sale recorded!', 'success');
      setIsInvoiceModalOpen(true);
      fetchData();
    } catch (err: any) { console.error(err); showNotification(err?.message || 'Sale failed', 'error'); }
  };

  const handleCustomerAdded = (newCustomer: Party) => {
    setCustomers(prev => [...prev, newCustomer]);
    setSelectedCustomer(newCustomer.id);
    setShowAddCustomer(false);
    showNotification(`${newCustomer.name} added!`, 'success');
  };

  if (loading) return (
    <AppShell>
      <div className="flex items-center justify-center h-full">
        <div className="w-10 h-10 rounded-full border-4 border-t-transparent animate-spin"
          style={{ borderColor: '#7c3aed', borderTopColor: 'transparent' }} />
      </div>
    </AppShell>
  );

  const selectedCustomerObj = customers.find(c => c.id === selectedCustomer);

  return (
    <AppShell>
      <div className="flex flex-col lg:flex-row gap-0 lg:gap-5 lg:p-6 h-full" style={{ minHeight: 'calc(100vh - 64px)' }}>

        {/* ── Left: Products ── */}
        <div className={`flex-1 flex flex-col overflow-hidden lg:rounded-2xl lg:border lg:shadow-sm ${showCart ? 'hidden lg:flex' : 'flex'}`} style={{ background: '#fff', borderColor: '#e2e8f0' }}>

          {/* Panel header */}
          <div className="px-5 py-4 border-b" style={{ borderColor: '#f1f5f9' }}>
            <h2 className="font-bold text-lg mb-3" style={{ color: '#0f172a' }}>Products</h2>
            <div className="flex gap-2">
              <div className="relative flex-grow">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: '#94a3b8' }} />
                <input type="text" placeholder="Search products…" value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl border text-sm" style={inputStyle} />
              </div>
              <select value={selectedCategory} onChange={e => setSelectedCategory(e.target.value)}
                className="px-3 py-2 rounded-xl border text-sm" style={inputStyle}>
                {allCategories.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>

          {/* Product grid */}
          <div className="flex-grow overflow-y-auto p-4">
            {filteredProducts.length === 0 ? (
              <div className="flex items-center justify-center h-40 text-sm" style={{ color: '#94a3b8' }}>No products found</div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
                {filteredProducts.map(p => (
                  <button key={p.id} onClick={() => addToCart(p)} disabled={p.quantity === 0}
                    className="text-left rounded-xl border p-3 flex flex-col justify-between transition-all hover:border-violet-300 hover:shadow-md active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
                    style={{ background: '#fafbff', borderColor: '#e2e8f0' }}>
                    <div>
                      <p className="font-semibold text-sm leading-snug" style={{ color: '#0f172a' }}>{p.name}</p>
                      <span className="text-xs px-1.5 py-0.5 rounded-full mt-1 inline-block" style={{ background: '#ede9fe', color: '#6d28d9' }}>{p.category}</span>
                    </div>
                    <div className="mt-3 flex justify-between items-end">
                      <p className="text-base font-extrabold" style={{ color: '#7c3aed' }}>₹{p.price}</p>
                      <p className="text-xs" style={{ color: p.quantity <= 10 ? '#d97706' : '#94a3b8' }}>
                        {p.quantity === 0 ? 'Out' : `${p.quantity} left`}
                      </p>
                    </div>
                    {cart.find(i => i.id === p.id) && (
                      <div className="mt-2 text-xs text-center py-1 rounded-lg font-semibold" style={{ background: '#ede9fe', color: '#6d28d9' }}>
                        In cart: {cart.find(i => i.id === p.id)?.qty}
                      </div>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ── Right: Cart ── */}
        <div className={`w-full lg:w-96 flex-shrink-0 flex flex-col lg:rounded-2xl lg:border lg:shadow-sm overflow-hidden ${showCart ? 'flex' : 'hidden lg:flex'}`} style={{ background: '#fff', borderColor: '#e2e8f0' }}>

          {/* Cart header */}
          <div className="px-5 py-4 border-b flex items-center gap-2" style={{ borderColor: '#f1f5f9', background: 'linear-gradient(135deg, #faf5ff, #eff6ff)' }}>
            <ShoppingCart size={20} style={{ color: '#7c3aed' }} />
            <h2 className="font-bold text-lg flex-1" style={{ color: '#0f172a' }}>Current Sale</h2>
            {cart.length > 0 && (
              <span className="text-xs px-2.5 py-1 rounded-full font-bold text-white" style={{ background: '#7c3aed' }}>
                {cart.length} item{cart.length > 1 ? 's' : ''}
              </span>
            )}
          </div>

          {/* Customer selector */}
          <div className="px-5 py-4 border-b" style={{ borderColor: '#f1f5f9' }}>
            <div className="flex items-center justify-between mb-2">
              <label className={labelCls}>Customer</label>
              <button onClick={() => setShowAddCustomer(!showAddCustomer)}
                className="flex items-center gap-1 text-xs font-semibold transition-all hover:opacity-80"
                style={{ color: '#7c3aed' }}>
                <UserPlus size={14} /> New Customer
              </button>
            </div>

            {!showAddCustomer ? (
              <div className="relative">
                <select value={selectedCustomer} onChange={e => setSelectedCustomer(e.target.value)}
                  className="w-full pl-4 pr-8 py-2.5 rounded-xl border text-sm appearance-none"
                  style={inputStyle}>
                  <option value="">— Select customer —</option>
                  {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <ChevronDown size={15} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: '#94a3b8' }} />
              </div>
            ) : (
              <QuickAddCustomer onSave={handleCustomerAdded} onCancel={() => setShowAddCustomer(false)} />
            )}

            {/* Selected customer chip */}
            {selectedCustomerObj && !showAddCustomer && (
              <div className="mt-2 flex items-center gap-2 px-3 py-2 rounded-xl border" style={{ background: '#faf5ff', borderColor: '#ddd6fe' }}>
                <div className="w-7 h-7 rounded-lg flex items-center justify-center text-sm font-bold text-white"
                  style={{ background: 'linear-gradient(135deg,#7c3aed,#06b6d4)' }}>
                  {selectedCustomerObj.name.charAt(0)}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold truncate" style={{ color: '#6d28d9' }}>{selectedCustomerObj.name}</p>
                  <p className="text-xs truncate" style={{ color: '#94a3b8' }}>{selectedCustomerObj.phone}</p>
                </div>
              </div>
            )}
          </div>

          {/* Cart items */}
          <div className="flex-grow overflow-y-auto px-5 py-4 space-y-2">
            {cart.length > 0 ? cart.map(item => (
              <div key={item.id} className="flex items-center gap-3 rounded-xl p-3 border"
                style={{ background: '#f8faff', borderColor: '#e2e8f0' }}>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate" style={{ color: '#0f172a' }}>{item.name}</p>
                  <p className="text-xs" style={{ color: '#7c3aed' }}>₹{item.price} each</p>
                </div>
                <div className="flex items-center gap-1 rounded-lg border overflow-hidden" style={{ borderColor: '#e2e8f0' }}>
                  <button onClick={() => updateQty(item.id, item.qty - 1)}
                    className="w-7 h-8 flex items-center justify-center text-lg font-medium hover:bg-slate-100 transition-all"
                    style={{ color: '#475569' }}>−</button>
                  <span className="w-8 h-8 flex items-center justify-center text-sm font-bold" style={{ color: '#0f172a' }}>{item.qty}</span>
                  <button onClick={() => updateQty(item.id, item.qty + 1)}
                    className="w-7 h-8 flex items-center justify-center text-lg font-medium hover:bg-slate-100 transition-all"
                    style={{ color: '#475569' }}>+</button>
                </div>
                <div className="text-right w-16">
                  <p className="text-sm font-bold" style={{ color: '#0f172a' }}>₹{(item.price * item.qty).toFixed(0)}</p>
                  <button onClick={() => removeFromCart(item.id)}
                    className="text-xs hover:text-red-500 transition-colors" style={{ color: '#cbd5e1' }}>
                    remove
                  </button>
                </div>
              </div>
            )) : (
              <div className="flex flex-col items-center justify-center h-40">
                <ShoppingCart size={36} className="mb-2" style={{ color: '#e2e8f0' }} />
                <p className="text-sm" style={{ color: '#94a3b8' }}>Click products to add them</p>
              </div>
            )}
          </div>

          {/* Order summary + checkout */}
          <div className="px-5 pt-4 pb-24 lg:pb-4 border-t space-y-4" style={{ borderColor: '#f1f5f9', background: '#fafbff' }}>

            {/* Quick Settings */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] uppercase font-bold text-slate-500 mb-1 block">Discount (₹)</label>
                <input type="number" value={discount || ''} onChange={e => setDiscount(Number(e.target.value))}
                  className="w-full px-2 py-1.5 rounded-lg border text-sm" placeholder="0" />
              </div>
              <div>
                <label className="text-[10px] uppercase font-bold text-slate-500 mb-1 block">Tax (GST %)</label>
                <select value={taxRate} onChange={e => setTaxRate(Number(e.target.value))} className="w-full px-2 py-1.5 rounded-lg border text-sm bg-white">
                  <option value={0}>0%</option>
                  <option value={5}>5%</option>
                  <option value={12}>12%</option>
                  <option value={18}>18%</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] uppercase font-bold text-slate-500 mb-1 block">Payment</label>
                <select value={paymentMethod} onChange={e => setPaymentMethod(e.target.value)} className="w-full px-2 py-1.5 rounded-lg border text-sm bg-white">
                  <option value="Cash">Cash</option>
                  <option value="UPI">UPI / QR</option>
                  <option value="Card">Card</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] uppercase font-bold text-slate-500 mb-1 block">Status</label>
                <select value={status} onChange={e => setStatus(e.target.value)} className="w-full px-2 py-1.5 rounded-lg border text-sm bg-white">
                  <option value="Paid">Paid</option>
                  <option value="Unpaid (Udhaar)">Unpaid</option>
                </select>
              </div>
            </div>

            <div className="space-y-2 mb-2">
              <div className="flex justify-between text-sm" style={{ color: '#64748b' }}>
                <span>Subtotal ({cart.length} items)</span>
                <span>₹{subtotal.toFixed(2)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-sm" style={{ color: '#ef4444' }}>
                  <span>Discount</span>
                  <span>-₹{discount.toFixed(2)}</span>
                </div>
              )}
              {taxAmount > 0 && (
                <div className="flex justify-between text-sm" style={{ color: '#64748b' }}>
                  <span>Tax ({taxRate}%)</span>
                  <span>+₹{taxAmount.toFixed(2)}</span>
                </div>
              )}
              <div className="h-px my-1" style={{ background: '#e2e8f0' }} />
              <div className="flex justify-between font-extrabold text-lg">
                <span style={{ color: '#0f172a' }}>Total</span>
                <span style={{ color: '#7c3aed' }}>₹{total.toFixed(2)}</span>
              </div>
            </div>
            <button onClick={handleFinalizeSale} disabled={cart.length === 0 || !selectedCustomer}
              className="w-full py-3 rounded-xl text-sm font-bold text-white flex items-center justify-center gap-2 transition-all hover:opacity-90 active:scale-95 shadow-md disabled:opacity-40 disabled:cursor-not-allowed"
              style={{ background: 'linear-gradient(135deg,#7c3aed,#06b6d4)' }}>
              <FileText size={17} /> Finalize & Generate Invoice
            </button>
          </div>
        </div>

        {/* Invoice modal */}
        <Modal isOpen={isInvoiceModalOpen} onClose={() => { setIsInvoiceModalOpen(false); setCart([]); setDiscount(0); }} title="Sale Complete 🎉" maxWidth="max-w-4xl">
          {lastInvoice && (
            <Invoice {...lastInvoice} customer={selectedCustomerObj}
              onClose={() => { setIsInvoiceModalOpen(false); setCart([]); setDiscount(0); }} />
          )}
        </Modal>

        {/* ── Mobile floating cart button ── */}
        <button
          onClick={() => setShowCart(!showCart)}
          className="lg:hidden fixed bottom-20 right-4 z-30 flex items-center gap-2 py-3 px-4 rounded-2xl shadow-xl font-bold text-white text-sm"
          style={{ background: 'linear-gradient(135deg,#7c3aed,#06b6d4)' }}>
          {showCart ? (
            <><Package size={18} /> Products</>
          ) : (
            <><ShoppingCart size={18} />
              {cart.length > 0 && (
                <span className="bg-white text-violet-700 rounded-full w-5 h-5 flex items-center justify-center text-xs font-black">
                  {cart.length}
                </span>
              )}
              Cart
            </>
          )}
        </button>
      </div>
    </AppShell>
  );
}
