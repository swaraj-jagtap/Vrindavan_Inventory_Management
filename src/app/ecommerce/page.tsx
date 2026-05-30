'use client';
export const dynamic = 'force-dynamic';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { 
  Globe, 
  EyeOff, 
  Search, 
  Sprout, 
  Package, 
  Edit3, 
  Loader2, 
  Leaf, 
  CheckCircle,
  Plus,
  X,
  Trash2
} from 'lucide-react';
import { toast } from 'sonner';
import AppShell from '@/components/AppShell';

interface IMSProduct {
  id: string;
  sku: string;
  name: string;
  category: string;
  quantity: number;
  price: number;
  description: string;
  tagline?: string;
  image?: string;
  light?: 'low' | 'medium' | 'high';
  water?: 'low' | 'medium' | 'high';
  care?: 'beginner' | 'intermediate' | 'advanced';
  placement?: 'indoor' | 'outdoor' | 'both';
  rating?: number;
  review_count?: number;
  care_tips?: string[];
  is_online?: boolean;
}

interface IMSSale {
  id: string;
  total_amount: number;
  invoice_no: string;
  payment_method: string;
  status: string;
  created_at: string;
  parties: {
    name: string;
    phone: string;
    address: string;
  };
  sale_items: Array<{
    id: string;
    quantity: number;
    price: number;
    products: {
      name: string;
      sku: string;
    };
  }>;
}

export default function EcommerceCurationPage() {
  const [activeTab, setActiveTab] = useState<'catalog' | 'orders'>('catalog');
  const [products, setProducts] = useState<IMSProduct[]>([]);
  const [sales, setSales] = useState<IMSSale[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Modal / Curation states
  const [isCurationOpen, setIsCurationOpen] = useState(false);
  const [curatedProduct, setCuratedProduct] = useState<IMSProduct | null>(null);
  
  // Curated field states
  const [onlineName, setOnlineName] = useState('');
  const [onlinePrice, setOnlinePrice] = useState(0);
  const [onlineTagline, setOnlineTagline] = useState('');
  const [onlineImage, setOnlineImage] = useState('');
  const [onlineDescription, setOnlineDescription] = useState('');
  const [onlineLight, setOnlineLight] = useState<'low' | 'medium' | 'high'>('medium');
  const [onlineWater, setOnlineWater] = useState<'low' | 'medium' | 'high'>('medium');
  const [onlineCare, setOnlineCare] = useState<'beginner' | 'intermediate' | 'advanced'>('beginner');
  const [onlinePlacement, setOnlinePlacement] = useState<'indoor' | 'outdoor' | 'both'>('indoor');
  const [onlineTips, setOnlineTips] = useState<string[]>([]);
  const [newTip, setNewTip] = useState('');
  const [onlineIsOnline, setOnlineIsOnline] = useState(false);

  useEffect(() => {
    fetchCatalog();
    fetchOrders();
  }, []);

  const fetchCatalog = async () => {
    setLoadingCatalog(true);
    try {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .order('name', { ascending: true });
        
      if (error) throw error;
      setProducts(data || []);
    } catch (err: any) {
      toast.error(err.message || 'Failed to load product catalog.');
    } finally {
      setLoadingCatalog(false);
    }
  };

  const fetchOrders = async () => {
    setLoadingOrders(true);
    try {
      const { data, error } = await supabase
        .from('sales')
        .select(`
          id,
          total_amount,
          invoice_no,
          payment_method,
          status,
          created_at,
          parties (name, phone, address),
          sale_items (id, quantity, price, products (name, sku))
        `)
        .order('created_at', { ascending: false });
        
      if (error) throw error;
      setSales((data as any) || []);
    } catch (err: any) {
      toast.error(err.message || 'Failed to load dynamic e-commerce orders.');
    } finally {
      setLoadingOrders(false);
    }
  };

  // Toggle listing status in real time
  const handleToggleOnline = async (product: IMSProduct) => {
    const nextStatus = !product.is_online;
    
    // Optimistic UI update
    setProducts(products.map(p => p.sku === product.sku ? { ...p, is_online: nextStatus } : p));
    
    try {
      const { error } = await supabase
        .from('products')
        .update({ is_online: nextStatus })
        .eq('sku', product.sku);
        
      if (error) throw error;
      toast.success(`${product.name} listing toggled ${nextStatus ? 'ONLINE' : 'OFFLINE'}.`);
    } catch (err: any) {
      setProducts(products.map(p => p.sku === product.sku ? { ...p, is_online: product.is_online } : p));
      toast.error(err.message || 'Failed to update listing status.');
    }
  };

  // Open listing modal
  const openCuration = (product: IMSProduct) => {
    setCuratedProduct(product);
    setOnlineName(product.name || '');
    setOnlinePrice(product.price || 0);
    setOnlineTagline(product.tagline || '');
    setOnlineImage(product.image || '/assets/placeholder.jpg');
    setOnlineDescription(product.description || '');
    setOnlineLight(product.light || 'medium');
    setOnlineWater(product.water || 'medium');
    setOnlineCare(product.care || 'beginner');
    setOnlinePlacement(product.placement || 'indoor');
    setOnlineTips(product.care_tips || []);
    setOnlineIsOnline(product.is_online || false);
    setIsCurationOpen(true);
  };

  // Save enriched details
  const saveCuration = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!curatedProduct) return;
    
    try {
      const { error } = await supabase
        .from('products')
        .update({
          name: onlineName,
          price: onlinePrice,
          tagline: onlineTagline,
          image: onlineImage,
          description: onlineDescription,
          light: onlineLight,
          water: onlineWater,
          care: onlineCare,
          placement: onlinePlacement,
          care_tips: onlineTips,
          is_online: onlineIsOnline
        })
        .eq('sku', curatedProduct.sku);
        
      if (error) throw error;
      toast.success(`${onlineName} storefront details saved.`);
      setIsCurationOpen(false);
      fetchCatalog(); // Reload to refresh
    } catch (err: any) {
      toast.error(err.message || 'Failed to save product curation details.');
    }
  };

  const handleAddTip = () => {
    if (newTip.trim()) {
      setOnlineTips([...onlineTips, newTip.trim()]);
      setNewTip('');
    }
  };

  const handleRemoveTip = (index: number) => {
    setOnlineTips(onlineTips.filter((_, i) => i !== index));
  };

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    p.sku.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const statsTotalProducts = products.length;
  const statsOnlineCount = products.filter(p => p.is_online).length;
  const statsOfflineCount = statsTotalProducts - statsOnlineCount;
  const statsLowStock = products.filter(p => p.quantity <= 10).length;

  return (
    <AppShell>
      <div className="p-4 sm:p-6 space-y-6">
        {/* Title */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Online E-Commerce Curation</h2>
            <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>Configure which available plants are displayed on the public storefront</p>
          </div>
          <div className="flex gap-2">
            <button 
              onClick={() => setActiveTab(activeTab === 'catalog' ? 'orders' : 'catalog')}
              className="text-xs font-bold border rounded-xl px-4 py-2 bg-slate-100 hover:bg-slate-200 transition-all"
            >
              {activeTab === 'catalog' ? 'View Online Orders Log' : 'Back to IMS Catalog'}
            </button>
          </div>
        </div>

        {/* METRICS CARDS */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="rounded-2xl border p-4 sm:p-5 flex items-center justify-between shadow-sm bg-white" style={{ borderColor: 'var(--border)' }}>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider mb-0.5" style={{ color: 'var(--text-muted)' }}>IMS Products</p>
              <p className="text-2xl font-extrabold text-slate-800">{statsTotalProducts}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-600"><Package size={20} /></div>
          </div>

          <div className="rounded-2xl border p-4 sm:p-5 flex items-center justify-between shadow-sm bg-white" style={{ borderColor: 'var(--border)' }}>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider mb-0.5" style={{ color: 'var(--text-muted)' }}>Listed Online</p>
              <p className="text-2xl font-extrabold text-emerald-600">{statsOnlineCount}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600"><Globe size={20} /></div>
          </div>

          <div className="rounded-2xl border p-4 sm:p-5 flex items-center justify-between shadow-sm bg-white" style={{ borderColor: 'var(--border)' }}>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider mb-0.5" style={{ color: 'var(--text-muted)' }}>In-Store Only</p>
              <p className="text-2xl font-extrabold text-amber-600">{statsOfflineCount}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600"><EyeOff size={20} /></div>
          </div>

          <div className="rounded-2xl border p-4 sm:p-5 flex items-center justify-between shadow-sm bg-white" style={{ borderColor: 'var(--border)' }}>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider mb-0.5" style={{ color: 'var(--text-muted)' }}>Low Stock</p>
              <p className="text-2xl font-extrabold text-rose-600">{statsLowStock}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-rose-50 flex items-center justify-center text-rose-600"><Sprout size={20} /></div>
          </div>
        </div>

        {/* ==================== TAB 1: CATALOG CURATION ==================== */}
        {activeTab === 'catalog' && (
          <div className="bg-white rounded-2xl border shadow-sm overflow-hidden" style={{ borderColor: 'var(--border)' }}>
            {/* Search inputs */}
            <div className="p-4 border-b flex flex-col sm:flex-row gap-3 items-center justify-between" style={{ borderColor: 'var(--border)' }}>
              <div className="relative w-full sm:max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4" style={{ color: 'var(--text-muted)' }} />
                <input 
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search products by SKU or Name..."
                  className="pl-9 pr-4 h-10 w-full rounded-xl border text-sm outline-none focus:ring-1 focus:ring-emerald-500 bg-slate-50/50"
                  style={{ borderColor: 'var(--border)' }}
                />
              </div>
              <button 
                onClick={fetchCatalog}
                className="text-xs font-bold border h-10 px-4 rounded-xl hover:bg-slate-50 transition-all shrink-0 w-full sm:w-auto"
                style={{ borderColor: 'var(--border)' }}
              >
                Sync IMS Rows
              </button>
            </div>

            {/* Catalog list */}
            {loadingCatalog ? (
              <div className="py-20 flex flex-col items-center justify-center text-slate-400">
                <Loader2 className="h-8 w-8 animate-spin text-emerald-600 mb-2" />
                <p className="text-xs font-semibold">Reading live IMS products...</p>
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="py-20 text-center text-slate-400">
                <p className="text-sm font-semibold">No IMS products match your query.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b text-xs font-bold text-slate-500 uppercase tracking-wider" style={{ borderColor: 'var(--border)' }}>
                      <th className="px-5 py-3">SKU</th>
                      <th className="px-5 py-3">Product Name</th>
                      <th className="px-5 py-3">IMS Stock</th>
                      <th className="px-5 py-3">Public Price</th>
                      <th className="px-5 py-3">Public Storefront Listing</th>
                      <th className="px-5 py-3 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y text-xs text-slate-700" style={{ borderColor: 'var(--border)' }}>
                    {filteredProducts.map((product) => {
                      const isRichlyCurated = product.tagline && product.image && product.image !== '/assets/placeholder.jpg';
                      return (
                        <tr key={product.sku} className="hover:bg-slate-50/25">
                          <td className="px-5 py-4 font-mono text-[10px] font-bold text-slate-500">{product.sku}</td>
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <div className="h-10 w-10 rounded border overflow-hidden shrink-0 bg-slate-50" style={{ borderColor: 'var(--border)' }}>
                                <img src={product.image || '/assets/placeholder.jpg'} alt={product.name} className="h-full w-full object-cover" />
                              </div>
                              <div>
                                <p className="font-bold text-slate-800 leading-snug">{product.name}</p>
                                <p className="text-[10px] text-slate-400 capitalize mt-0.5">{product.category}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-4">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full font-bold ${product.quantity <= 10 ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>
                              {product.quantity} left
                            </span>
                          </td>
                          <td className="px-5 py-4 font-bold text-slate-800">₹{product.price}</td>
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <button 
                                onClick={() => handleToggleOnline(product)}
                                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${product.is_online ? 'bg-emerald-600' : 'bg-slate-200'}`}
                              >
                                <span className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${product.is_online ? 'translate-x-4' : 'translate-x-0'}`} />
                              </button>
                              
                              <span className={`inline-flex items-center gap-1 font-bold ${product.is_online ? 'text-emerald-700' : 'text-slate-400'}`}>
                                {product.is_online ? (
                                  <><Globe size={12} /> Live Storefront</>
                                ) : (
                                  <><EyeOff size={12} /> In-Store Only</>
                                )}
                              </span>
                            </div>
                          </td>
                          <td className="px-5 py-4 text-center">
                            <button 
                              onClick={() => openCuration(product)}
                              className={`h-8 px-3 rounded-lg text-xs font-bold border transition-all flex items-center gap-1 mx-auto ${isRichlyCurated ? 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100' : 'bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100'}`}
                            >
                              <Edit3 size={12} /> 
                              {isRichlyCurated ? 'Curated' : 'Enrich Assets'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ==================== TAB 2: ORDERS LOG ==================== */}
        {activeTab === 'orders' && (
          <div className="bg-white rounded-2xl border shadow-sm overflow-hidden" style={{ borderColor: 'var(--border)' }}>
            <div className="p-4 border-b flex justify-between items-center bg-slate-50/20" style={{ borderColor: 'var(--border)' }}>
              <h3 className="font-bold text-slate-800 text-sm">Recent Storefront Online Sales Orders</h3>
              <button onClick={fetchOrders} className="text-xs font-bold border h-8 px-3 rounded-lg hover:bg-slate-50 transition-all">
                Sync Orders
              </button>
            </div>

            {loadingOrders ? (
              <div className="py-20 flex flex-col items-center justify-center text-slate-400">
                <Loader2 className="h-8 w-8 animate-spin text-emerald-600 mb-2" />
                <p className="text-xs font-semibold">Loading checkout invoices...</p>
              </div>
            ) : sales.length === 0 ? (
              <div className="py-20 text-center text-slate-400">
                <p className="text-sm font-semibold">No website storefront purchases logged yet.</p>
              </div>
            ) : (
              <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
                {sales.map((sale) => (
                  <div key={sale.id} className="p-5 hover:bg-slate-50/10">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[10px] font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded border" style={{ borderColor: 'var(--border)' }}>
                            Invc: {sale.invoice_no}
                          </span>
                          <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                            <CheckCircle size={10} /> {sale.status}
                          </span>
                        </div>
                        <p className="text-xs font-bold text-slate-800 mt-1">
                          Buyer: {sale.parties?.name || 'Guest User'} ({sale.parties?.phone || 'N/A'})
                        </p>
                        <p className="text-[10px] text-slate-400 mt-0.5">
                          Delivery Dest: {sale.parties?.address || 'N/A'}
                        </p>
                      </div>
                      <div className="text-left md:text-right shrink-0">
                        <p className="text-[10px] text-slate-400">Total Paid via {sale.payment_method}</p>
                        <p className="text-base font-extrabold text-emerald-900">₹{sale.total_amount}</p>
                        <p className="text-[9px] text-slate-400 mt-0.5">
                          {new Date(sale.created_at).toLocaleString('en-IN')}
                        </p>
                      </div>
                    </div>

                    {/* Sale Items grid */}
                    <div className="bg-slate-50/80 p-3 rounded-lg border border-slate-100 grid sm:grid-cols-2 md:grid-cols-3 gap-2">
                      {sale.sale_items?.map((item) => (
                        <div key={item.id} className="bg-white p-2.5 rounded border border-slate-100 flex items-center justify-between gap-3 text-[11px] shadow-sm">
                          <div className="min-w-0">
                            <p className="font-bold text-slate-700 truncate">{item.products?.name || 'Product'}</p>
                            <p className="text-[9px] text-slate-400 font-mono">SKU: {item.products?.sku}</p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="font-bold text-slate-600">qty: {item.quantity}</p>
                            <p className="text-[8px] text-slate-400">₹{item.price} ea</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ==================== CURATION MODAL DRAWER ==================== */}
      {isCurationOpen && curatedProduct && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-2xl rounded-2xl border shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            {/* Header */}
            <div className="p-4 bg-slate-800 text-white flex items-center justify-between shrink-0">
              <div>
                <p className="text-[10px] font-bold text-slate-400 font-mono tracking-wider">Curation Hub / Live Product Upgrade</p>
                <h3 className="text-base font-extrabold mt-0.5">Curating: {curatedProduct.name}</h3>
              </div>
              <button 
                onClick={() => setIsCurationOpen(false)}
                className="h-8 w-8 rounded-full bg-slate-700 hover:bg-slate-600 text-white flex items-center justify-center transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            {/* Scroll Area */}
            <form onSubmit={saveCuration} className="p-5 md:p-6 space-y-5 overflow-y-auto flex-1 text-slate-700">
              <div className="grid md:grid-cols-2 gap-4">
                {/* Product details */}
                <div className="space-y-3.5">
                  <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest border-b pb-1.5">Storefront Details</h4>
                  
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500">Public Online Name</label>
                    <input required type="text" value={onlineName} onChange={(e) => setOnlineName(e.target.value)} className="h-9 w-full rounded-lg border px-3 text-xs outline-none bg-slate-50 focus:ring-1 focus:ring-emerald-500" style={{ borderColor: 'var(--border)' }} />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-500">Online Retail Price (₹)</label>
                      <input required type="number" value={onlinePrice} onChange={(e) => setOnlinePrice(Number(e.target.value))} className="h-9 w-full rounded-lg border px-3 text-xs outline-none bg-slate-50 focus:ring-1 focus:ring-emerald-500" style={{ borderColor: 'var(--border)' }} />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-500">IMS SKU (Read-Only)</label>
                      <input disabled value={curatedProduct.sku} className="h-9 w-full rounded-lg border px-3 text-xs bg-slate-100 text-slate-400 font-mono outline-none" style={{ borderColor: 'var(--border)' }} />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500">Storefront Botanical Tagline</label>
                    <input type="text" value={onlineTagline} onChange={(e) => setOnlineTagline(e.target.value)} className="h-9 w-full rounded-lg border px-3 text-xs outline-none bg-slate-50 focus:ring-1 focus:ring-emerald-500" style={{ borderColor: 'var(--border)' }} placeholder="e.g. Statement leaves, easy vibes" />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500">E-Commerce Product Image URL</label>
                    <input type="text" value={onlineImage} onChange={(e) => setOnlineImage(e.target.value)} className="h-9 w-full rounded-lg border px-3 text-xs font-mono outline-none bg-slate-50 focus:ring-1 focus:ring-emerald-500" style={{ borderColor: 'var(--border)' }} />
                  </div>
                </div>

                {/* E-commerce parameters */}
                <div className="space-y-3.5">
                  <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest border-b pb-1.5">Care & Category Tags</h4>
                  
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-500">Sunlight Level</label>
                      <select 
                        value={onlineLight} 
                        onChange={(e) => setOnlineLight(e.target.value as any)}
                        className="w-full h-9 px-2 rounded-lg border text-xs bg-slate-50"
                        style={{ borderColor: 'var(--border)' }}
                      >
                        <option value="low">Low Light</option>
                        <option value="medium">Medium Light</option>
                        <option value="high">High Light</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-500">Water Intake</label>
                      <select 
                        value={onlineWater} 
                        onChange={(e) => setOnlineWater(e.target.value as any)}
                        className="w-full h-9 px-2 rounded-lg border text-xs bg-slate-50"
                        style={{ borderColor: 'var(--border)' }}
                      >
                        <option value="low">Low Water</option>
                        <option value="medium">Medium Water</option>
                        <option value="high">High Water</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-500">Care Grade</label>
                      <select 
                        value={onlineCare} 
                        onChange={(e) => setOnlineCare(e.target.value as any)}
                        className="w-full h-9 px-2 rounded-lg border text-xs bg-slate-50"
                        style={{ borderColor: 'var(--border)' }}
                      >
                        <option value="beginner">Beginner</option>
                        <option value="intermediate">Intermediate</option>
                        <option value="advanced">Advanced</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-500">Placement</label>
                      <select 
                        value={onlinePlacement} 
                        onChange={(e) => setOnlinePlacement(e.target.value as any)}
                        className="w-full h-9 px-2 rounded-lg border text-xs bg-slate-50"
                        style={{ borderColor: 'var(--border)' }}
                      >
                        <option value="indoor">Indoor Only</option>
                        <option value="outdoor">Outdoor Friendly</option>
                        <option value="both">Both</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500">Listing Description</label>
                    <textarea 
                      value={onlineDescription} 
                      onChange={(e) => setOnlineDescription(e.target.value)}
                      className="w-full h-20 p-2.5 rounded-lg border text-xs outline-none bg-slate-50 focus:ring-1 focus:ring-emerald-500"
                      style={{ borderColor: 'var(--border)' }}
                      placeholder="Write descriptive storefront details..."
                    />
                  </div>
                </div>
              </div>

              {/* Dynamic Care Tips Checklist */}
              <div className="space-y-2.5 pt-1.5">
                <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest border-b pb-1.5">Custom Care Tips Checklist</h4>
                <div className="flex gap-2">
                  <input 
                    type="text"
                    value={newTip} 
                    onChange={(e) => setNewTip(e.target.value)} 
                    placeholder="e.g. Mist leaves twice weekly to maintain humidity..." 
                    className="h-9 w-full rounded-lg border px-3 text-xs outline-none bg-slate-50 focus:ring-1 focus:ring-emerald-500"
                    style={{ borderColor: 'var(--border)' }}
                  />
                  <button type="button" onClick={handleAddTip} className="h-9 px-4 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shrink-0 flex items-center gap-1">
                    <Plus size={14} /> Add
                  </button>
                </div>
                
                {onlineTips.length === 0 ? (
                  <p className="text-[11px] text-slate-400 italic">No care tips added yet. Enrich this checklist above.</p>
                ) : (
                  <div className="max-h-[100px] overflow-y-auto space-y-1 border p-2.5 rounded-lg bg-slate-50/50">
                    {onlineTips.map((tip, index) => (
                      <div key={index} className="bg-white border p-2 rounded flex items-center justify-between gap-3 text-[11px] shadow-sm">
                        <span className="flex items-center gap-1 text-slate-600">
                          <Leaf size={11} className="text-emerald-600" /> {tip}
                        </span>
                        <button type="button" onClick={() => handleRemoveTip(index)} className="text-rose-500 hover:text-rose-700">
                          <Trash2 size={13} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Live list switch */}
              <div className="flex items-center justify-between p-4 bg-emerald-50 rounded-xl border border-emerald-100">
                <div>
                  <h5 className="font-bold text-emerald-950 text-xs flex items-center gap-1"><Globe size={13} /> Push Live to E-Commerce</h5>
                  <p className="text-[10px] text-emerald-800 mt-0.5">Allow online customers to browse and order this plant in the shop catalog.</p>
                </div>
                <button 
                  type="button"
                  onClick={() => setOnlineIsOnline(!onlineIsOnline)}
                  className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${onlineIsOnline ? 'bg-emerald-600' : 'bg-slate-200'}`}
                >
                  <span className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${onlineIsOnline ? 'translate-x-4' : 'translate-x-0'}`} />
                </button>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100 shrink-0">
                <button type="button" onClick={() => setIsCurationOpen(false)} className="h-10 px-4 rounded-xl border font-bold text-xs bg-white hover:bg-slate-50">
                  Cancel Changes
                </button>
                <button type="submit" className="h-10 px-5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow">
                  Save Storefront Assets
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
