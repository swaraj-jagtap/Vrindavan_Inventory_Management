'use client';
export const dynamic = 'force-dynamic';

import { useEffect, useState, useCallback } from 'react';
import { Search, PlusCircle, Barcode, Trash2, Edit, Tag, Package } from 'lucide-react';
import Modal from '@/components/Modal';
import { BarcodeCanvas } from '@/components/Barcode';
import PriceLabel from '@/components/PriceLabel';
import AppShell from '@/components/AppShell';
import { supabase } from '@/lib/supabase';
import { Product } from '@/lib/types';
import { useApp } from '@/context/AppContext';

const inputCls = "w-full px-4 py-2.5 rounded-xl border text-sm transition-all";
const inputStyle = { background: '#f8faff', borderColor: '#e2e8f0', color: '#0f172a' };
const labelCls = "block text-xs font-semibold uppercase tracking-wider mb-1.5";
const labelStyle = { color: '#64748b' };

type ProductFormData = {
  name: string; category: string; sku: string;
  quantity: number | ''; price: number | '';
  description: string; expiry_date: string;
};

function ProductForm({ product, onSave, onCancel }: { product: Product | null; onSave: (d: ProductFormData) => void; onCancel: () => void }) {
  const [formData, setFormData] = useState<ProductFormData>({
    name: product?.name || '', category: product?.category || '', sku: product?.sku || '',
    quantity: product ? product.quantity : '', price: product ? product.price : '',
    description: product?.description || '',
    expiry_date: product?.expiry_date ? new Date(product.expiry_date).toISOString().split('T')[0] : '',
  });
  const predefinedCategories = ['Indoor', 'Outdoor', 'Pots', 'Spray', 'Watering Can', 'Manure'];
  const [isCustomCategory, setIsCustomCategory] = useState(() => {
    return product?.category ? !predefinedCategories.includes(product.category) : false;
  });
  const [skuError, setSkuError] = useState('');
  const [isGeneratingSku, setIsGeneratingSku] = useState(false);

  const h = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    if (name === 'category' && value === 'OTHER') {
      setIsCustomCategory(true);
      setFormData(prev => ({ ...prev, category: '' }));
      return;
    }
    if (name === 'sku') setSkuError(''); // Clear error on edit
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  // Check if a SKU is already taken in the DB
  const checkSkuUnique = async (sku: string, excludeId?: string) => {
    if (!sku.trim()) return;
    const query = supabase.from('products').select('id').eq('sku', sku.trim());
    const { data } = await query;
    const conflict = (data || []).find(p => p.id !== excludeId);
    if (conflict) {
      setSkuError('⚠️ This SKU/Barcode is already used by another product.');
    } else {
      setSkuError('');
    }
  };

  // Auto Gen: keeps trying until DB confirms the number is free
  const handleAutoGen = async () => {
    setIsGeneratingSku(true);
    setSkuError('');
    let attempts = 0;
    while (attempts < 10) {
      const candidate = String(Math.floor(100000000000 + Math.random() * 900000000000));
      const { data } = await supabase.from('products').select('id').eq('sku', candidate);
      if (!data || data.length === 0) {
        setFormData(prev => ({ ...prev, sku: candidate }));
        setIsGeneratingSku(false);
        return;
      }
      attempts++;
    }
    setIsGeneratingSku(false);
    setSkuError('Could not generate a unique SKU. Please try again.');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (skuError) return; // Block save if there's a SKU conflict
    onSave(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div><label className={labelCls} style={labelStyle}>Product Name</label><input type="text" name="name" value={formData.name} onChange={h} placeholder="e.g. Rose" className={inputCls} style={inputStyle} required /></div>
        <div>
          <label className={labelCls} style={labelStyle}>Category</label>
          {isCustomCategory ? (
            <div className="flex gap-2">
              <input type="text" name="category" value={formData.category} onChange={h} placeholder="New category..." className={inputCls} style={inputStyle} required autoFocus />
              <button type="button" onClick={() => { setIsCustomCategory(false); setFormData(p => ({ ...p, category: '' })); }} className="px-3 py-2 rounded-xl border text-xs font-semibold text-gray-500 hover:bg-gray-50 bg-white shadow-sm">Back</button>
            </div>
          ) : (
            <select name="category" value={formData.category} onChange={h} className={inputCls} style={inputStyle} required>
              <option value="" disabled>Select category...</option>
              {predefinedCategories.map(c => <option key={c} value={c}>{c}</option>)}
              <option value="OTHER" style={{ fontWeight: 'bold', color: '#16a34a' }}>+ Add Category</option>
            </select>
          )}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelCls} style={labelStyle}>SKU / Barcode Number</label>
          <div className="flex gap-2">
            <input
              type="text" name="sku" value={formData.sku} onChange={h}
              onBlur={() => checkSkuUnique(formData.sku, product?.id)}
              placeholder="e.g. 10459385"
              className={inputCls}
              style={{ ...inputStyle, borderColor: skuError ? '#ef4444' : '#e2e8f0' }}
              required
            />
            <button
              type="button"
              onClick={handleAutoGen}
              disabled={isGeneratingSku}
              className="px-3 py-2 rounded-xl text-xs font-semibold text-white transition-all hover:opacity-90 shadow-sm whitespace-nowrap disabled:opacity-60"
              style={{ background: '#16a34a' }}>
              {isGeneratingSku ? '...' : 'Auto Gen'}
            </button>
          </div>
          {skuError && <p className="text-xs mt-1.5 font-medium" style={{ color: '#ef4444' }}>{skuError}</p>}
        </div>
        <div><label className={labelCls} style={labelStyle}>Quantity</label><input type="number" name="quantity" value={formData.quantity} onChange={h} placeholder="e.g. 50" className={inputCls} style={inputStyle} required /></div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className={labelCls} style={labelStyle}>Price (₹)</label><input type="number" name="price" value={formData.price} onChange={h} placeholder="e.g. 250" className={inputCls} style={inputStyle} required /></div>
        <div><label className={labelCls} style={labelStyle}>Expiry Date</label><input type="date" name="expiry_date" value={formData.expiry_date} onChange={h} className={inputCls} style={inputStyle} /></div>
      </div>
      <div><label className={labelCls} style={labelStyle}>Description</label><textarea name="description" value={formData.description} onChange={h} placeholder="Optional…" rows={2} className={`${inputCls} resize-none`} style={inputStyle} /></div>
      <div className="flex justify-end gap-3 pt-2">
        <button type="button" onClick={onCancel} className="px-5 py-2 rounded-xl text-sm border transition-all hover:bg-slate-50"
          style={{ borderColor: '#e2e8f0', color: '#475569' }}>Cancel</button>
        <button type="submit" disabled={!!skuError} className="px-5 py-2 rounded-xl text-sm font-semibold text-white transition-all hover:opacity-90 shadow-sm disabled:opacity-50"
          style={{ background: 'linear-gradient(135deg,#7c3aed,#06b6d4)' }}>Save Product</button>
      </div>
    </form>
  );
}

export default function InventoryPage() {
  const { showNotification } = useApp();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isBarcodeModalOpen, setIsBarcodeModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isPriceLabelModalOpen, setIsPriceLabelModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [selectedBarcode, setSelectedBarcode] = useState<Product | null>(null);
  const [selectedProductForLabel, setSelectedProductForLabel] = useState<Product | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('All');

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase.from('products').select('*').order('created_at', { ascending: false });
    if (error) showNotification('Failed to fetch products', 'error');
    else setProducts(data || []);
    setLoading(false);
  }, [showNotification]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  const allCategories = ['All', ...new Set(products.map(p => p.category))];
  const filtered = products
    .filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()))
    .filter(p => filterCategory === 'All' || p.category === filterCategory);

  const handleSave = async (productData: ProductFormData) => {
    try {
      const payload = {
        ...productData,
        quantity: productData.quantity === '' ? 0 : Number(productData.quantity),
        price: productData.price === '' ? 0 : Number(productData.price),
        expiry_date: productData.expiry_date || null,
      };
      if (editingProduct) {
        const { error } = await supabase.from('products').update(payload).eq('id', editingProduct.id);
        if (error) throw error;
        showNotification('Product updated!', 'success');
      } else {
        const { error } = await supabase.from('products').insert(payload);
        if (error) throw error;
        showNotification('Product added!', 'success');
      }
      fetchProducts();
    } catch (err: any) { console.error(err); showNotification(err?.message || 'Save failed', 'error'); }
    finally { setIsModalOpen(false); setEditingProduct(null); }
  };

  const handleDelete = async () => {
    if (!productToDelete) return;
    try {
      const { error } = await supabase.from('products').delete().eq('id', productToDelete.id);
      if (error) throw error;
      showNotification('Product deleted!', 'success');
      fetchProducts();
    } catch (err: any) { showNotification(err?.message || 'Delete failed', 'error'); }
    finally { setProductToDelete(null); setIsDeleteModalOpen(false); }
  };

  return (
    <AppShell>
      <div className="p-4 sm:p-6 space-y-5">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold" style={{ color: '#0f172a' }}>Inventory</h2>
            <p className="text-sm mt-0.5" style={{ color: '#94a3b8' }}>{products.length} products total</p>
          </div>
          <button onClick={() => { setEditingProduct(null); setIsModalOpen(true); }}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white shadow-sm transition-all hover:opacity-90 active:scale-95 w-full sm:w-auto"
            style={{ background: 'linear-gradient(135deg,#7c3aed,#06b6d4)' }}>
            <PlusCircle size={17} /> Add Product
          </button>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-grow">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: '#94a3b8' }} />
            <input type="text" placeholder="Search products…" value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 rounded-xl border text-sm" style={inputStyle} />
          </div>
          <select value={filterCategory} onChange={e => setFilterCategory(e.target.value)}
            className="px-4 py-2.5 rounded-xl border text-sm w-full sm:w-auto" style={inputStyle}>
            {allCategories.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        {/* Table */}
        {loading ? (
          <div className="flex justify-center py-20">
            <div className="w-10 h-10 rounded-full border-4 border-t-transparent animate-spin"
              style={{ borderColor: '#7c3aed', borderTopColor: 'transparent' }} />
          </div>
        ) : (
          <div className="rounded-2xl border overflow-hidden shadow-sm" style={{ borderColor: '#e2e8f0' }}>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ background: '#f8faff' }}>
                    {['Product', 'Category', 'Qty', 'Price', 'Actions'].map(h => (
                      <th key={h} className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider"
                        style={{ color: '#64748b' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((p, i) => (
                    <tr key={p.id} className="border-t transition-colors hover:bg-violet-50/40"
                      style={{ borderColor: '#f1f5f9', background: i % 2 === 0 ? '#ffffff' : '#fafbff' }}>
                      <td className="px-5 py-3.5">
                        <div>
                          <p className="font-medium" style={{ color: '#0f172a' }}>{p.name}</p>
                          {p.description && <p className="text-xs mt-0.5 truncate max-w-[180px]" style={{ color: '#94a3b8' }}>{p.description}</p>}
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="px-2.5 py-1 rounded-full text-xs font-semibold"
                          style={{ background: '#ede9fe', color: '#6d28d9' }}>{p.category}</span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="font-bold text-sm"
                          style={{ color: p.quantity <= 10 ? '#d97706' : '#0f172a' }}>
                          {p.quantity}
                        </span>
                        {p.quantity <= 10 && (
                          <span className="ml-1.5 text-xs px-1.5 py-0.5 rounded-full"
                            style={{ background: '#fef3c7', color: '#b45309' }}>low</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 font-bold" style={{ color: '#7c3aed' }}>₹{p.price}</td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-0.5">
                          {[
                            { icon: <Barcode size={16} />, bg: '#eff6ff', color: '#2563eb', onClick: () => { setSelectedBarcode(p); setIsBarcodeModalOpen(true); }, title: 'Barcode' },
                            { icon: <Tag size={16} />, bg: '#faf5ff', color: '#7c3aed', onClick: () => { setSelectedProductForLabel(p); setIsPriceLabelModalOpen(true); }, title: 'Label' },
                            { icon: <Edit size={16} />, bg: '#f0fdf4', color: '#16a34a', onClick: () => { setEditingProduct(p); setIsModalOpen(true); }, title: 'Edit' },
                            { icon: <Trash2 size={16} />, bg: '#fef2f2', color: '#dc2626', onClick: () => { setProductToDelete(p); setIsDeleteModalOpen(true); }, title: 'Delete' },
                          ].map(({ icon, bg, color, onClick, title }) => (
                            <button key={title} onClick={onClick} title={title}
                              className="p-2 rounded-lg transition-all"
                              style={{ color }}
                              onMouseEnter={e => (e.currentTarget.style.background = bg)}
                              onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                              {icon}
                            </button>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr><td colSpan={5} className="px-5 py-16 text-center" style={{ color: '#94a3b8' }}>
                      <Package size={32} className="mx-auto mb-2" style={{ color: '#cbd5e1' }} />
                      No products found.
                    </td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <Modal isOpen={isModalOpen} onClose={() => { setIsModalOpen(false); setEditingProduct(null); }} title={editingProduct ? 'Edit Product' : 'Add New Product'}>
          <ProductForm product={editingProduct} onSave={handleSave} onCancel={() => { setIsModalOpen(false); setEditingProduct(null); }} />
        </Modal>
        <Modal isOpen={isDeleteModalOpen} onClose={() => setIsDeleteModalOpen(false)} title="Delete Product">
          <p className="text-sm mb-5" style={{ color: '#475569' }}>Delete <span className="font-semibold text-slate-800">&quot;{productToDelete?.name}&quot;</span>? This cannot be undone.</p>
          <div className="flex justify-end gap-3">
            <button onClick={() => setIsDeleteModalOpen(false)} className="px-5 py-2 rounded-xl text-sm border hover:bg-slate-50" style={{ borderColor: '#e2e8f0', color: '#475569' }}>Cancel</button>
            <button onClick={handleDelete} className="px-5 py-2 rounded-xl text-sm font-semibold text-white" style={{ background: 'linear-gradient(135deg,#ef4444,#dc2626)' }}>Delete</button>
          </div>
        </Modal>
        <Modal isOpen={isBarcodeModalOpen} onClose={() => setIsBarcodeModalOpen(false)} title={`Barcode — ${selectedBarcode?.name}`}>
          <div className="flex flex-col items-center p-4 rounded-xl" style={{ background: '#1e293b' }}>
            {selectedBarcode && <BarcodeCanvas value={selectedBarcode.sku} />}
            <button onClick={() => window.print()} className="mt-5 px-5 py-2 rounded-xl text-sm font-semibold text-white" style={{ background: 'linear-gradient(135deg,#7c3aed,#06b6d4)' }}>Print</button>
          </div>
        </Modal>
        <Modal isOpen={isPriceLabelModalOpen} onClose={() => setIsPriceLabelModalOpen(false)} title={`Price Label — ${selectedProductForLabel?.name}`}>
          <PriceLabel product={selectedProductForLabel} />
        </Modal>
      </div>
    </AppShell>
  );
}
