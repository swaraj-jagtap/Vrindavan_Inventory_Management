'use client';
export const dynamic = 'force-dynamic';

import { useEffect, useState, useCallback } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Package, ShoppingCart, AlertTriangle, Clock, TrendingUp } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { Product, DashboardStats } from '@/lib/types';
import AppShell from '@/components/AppShell';

function StatCard({ title, value, icon, iconBg, sub, accent }: {
  title: string; value: string | number; icon: React.ReactNode;
  iconBg: string; sub?: string; accent: string;
}) {
  return (
    <div className="rounded-2xl border p-5 flex items-center justify-between transition-all hover:-translate-y-0.5 duration-200 shadow-sm"
      style={{ background: 'var(--bg-card)', borderColor: 'var(--border)' }}>
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>{title}</p>
        <p className="text-3xl font-extrabold" style={{ color: accent }}>{value}</p>
        {sub && <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>{sub}</p>}
      </div>
      <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-white flex-shrink-0" style={{ background: iconBg }}>
        {icon}
      </div>
    </div>
  );
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload?.length) {
    return (
      <div className="rounded-xl px-4 py-3 border text-sm shadow-lg"
        style={{ background: '#fff', borderColor: '#e2e8f0', color: '#0f172a' }}>
        <p className="font-semibold mb-1 text-slate-500">{label}</p>
        <p style={{ color: '#7c3aed' }}>₹{payload[0].value.toLocaleString()}</p>
      </div>
    );
  }
  return null;
};

export default function DashboardPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '1y'>('30d');

  const fmt = (v: number) => v >= 1000 ? `₹${(v / 1000).toFixed(1)}k` : `₹${v}`;

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const { data: productsData } = await supabase.from('products').select('*');
      const today = new Date().toISOString().split('T')[0];
      const { data: todaySales } = await supabase.from('sales').select('total_amount')
        .gte('created_at', `${today}T00:00:00`).lte('created_at', `${today}T23:59:59`);
      
      const startDate = new Date();
      if (timeRange === '7d') startDate.setDate(startDate.getDate() - 7);
      else if (timeRange === '30d') startDate.setDate(startDate.getDate() - 30);
      else if (timeRange === '1y') startDate.setFullYear(startDate.getFullYear() - 1);

      const { data: timeSalesData } = await supabase.from('sales')
        .select('total_amount, created_at').gte('created_at', startDate.toISOString());

      const prods = productsData || [];
      const totalInventoryValue = prods.reduce((acc: number, p: Product) => acc + p.price * p.quantity, 0);
      const todaySalesTotal = (todaySales || []).reduce((acc: number, s: any) => acc + s.total_amount, 0);

      // Fetch today's expenses
      const { data: todayExpenses } = await supabase.from('expenses').select('amount')
        .gte('date', `${today}T00:00:00`).lte('date', `${today}T23:59:59`);
      const todayExpTotal = (todayExpenses || []).reduce((acc: number, e: any) => acc + e.amount, 0);
      
      const salesByDate: Record<string, number> = {};
      (timeSalesData || []).forEach((s: any) => {
        let dateKey = '';
        if (timeRange === '1y') {
          dateKey = s.created_at.substring(0, 7); // YYYY-MM
        } else {
          dateKey = s.created_at.split('T')[0].slice(5); // MM-DD
        }
        salesByDate[dateKey] = (salesByDate[dateKey] || 0) + s.total_amount;
      });
      let monthlySales = Object.entries(salesByDate)
        .map(([date, sales]) => ({ date, sales }))
        .sort((a, b) => a.date.localeCompare(b.date));

      // Pad with an empty day if only 1 data point exists so the area chart draws a curve
      if (monthlySales.length === 1) {
        const d = new Date();
        d.setDate(d.getDate() - 1);
        const padKey = timeRange === '1y' ? d.toISOString().substring(0, 7) : d.toISOString().split('T')[0].slice(5);
        monthlySales.unshift({ date: padKey, sales: 0 });
      }

      setProducts(prods);
      setStats({
        totalInventoryValue,
        dailySales: todaySalesTotal,
        todayProfit: todaySalesTotal - todayExpTotal,
        monthlySales,
      });
    } finally { setLoading(false); }
  }, [timeRange]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const lowStockItems = products.filter(p => p.quantity <= 10);

  if (loading) return (
    <AppShell>
      <div className="flex h-full items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-full border-4 border-t-transparent animate-spin"
            style={{ borderColor: '#16a34a', borderTopColor: 'transparent' }} />
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Loading…</p>
        </div>
      </div>
    </AppShell>
  );

  return (
    <AppShell>
      <div className="p-4 sm:p-6 space-y-5">
        {/* Page title */}
        <div>
          <h2 className="text-xl sm:text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Dashboard</h2>
          <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>Live overview of your store</p>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <StatCard title="Inventory Value" value={fmt(stats?.totalInventoryValue || 0)} icon={<Package size={22} />} iconBg="linear-gradient(135deg,#7c3aed,#9d4edd)" sub="Total stock worth" accent="#7c3aed" />
          <StatCard title="Today's Sales" value={fmt(stats?.dailySales || 0)} icon={<TrendingUp size={22} />} iconBg="linear-gradient(135deg,#16a34a,#22c55e)" sub="Revenue today" accent="#16a34a" />
          <StatCard title="Today's Profit" value={fmt(stats?.todayProfit || 0)} icon={<TrendingUp size={22} />} iconBg={(stats?.todayProfit || 0) >= 0 ? "linear-gradient(135deg,#16a34a,#22c55e)" : "linear-gradient(135deg,#ef4444,#dc2626)"} sub="Sales minus expenses" accent={(stats?.todayProfit || 0) >= 0 ? '#16a34a' : '#ef4444'} />
          <StatCard title="Low Stock" value={lowStockItems.length} icon={<AlertTriangle size={22} />} iconBg="linear-gradient(135deg,#f59e0b,#d97706)" sub="Items ≤ 10 units" accent="#d97706" />
        </div>

        {/* Chart + alerts */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Chart */}
          <div className="lg:col-span-2 rounded-2xl border p-5 shadow-sm"
            style={{ background: 'var(--bg-card)', borderColor: 'var(--border)' }}>
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="font-semibold" style={{ color: 'var(--text-primary)' }}>Sales Overview</h3>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>Revenue (₹)</p>
              </div>
              <div className="flex items-center gap-3">
                <select 
                  value={timeRange} 
                  onChange={(e) => setTimeRange(e.target.value as any)}
                  className="text-xs border rounded-lg px-2 py-1.5 outline-none font-medium cursor-pointer"
                  style={{ borderColor: 'var(--border)', background: 'var(--bg-card)', color: 'var(--text-primary)' }}
                >
                  <option value="7d">Last 7 Days</option>
                  <option value="30d">Last 30 Days</option>
                  <option value="1y">Last 1 Year</option>
                </select>
                <div className="p-2 rounded-xl" style={{ background: '#dcfce7' }}>
                  <ShoppingCart size={18} style={{ color: '#16a34a' }} />
                </div>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={stats?.monthlySales || []} margin={{ top: 10, right: 12, left: -20, bottom: 4 }}>
                <defs>
                  <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22c55e" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#22c55e" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="date" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} dy={10} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} cursor={{ stroke: '#22c55e', strokeWidth: 1, strokeDasharray: '4 4', fill: 'transparent' }} />
                <Area type="monotone" dataKey="sales" stroke="#16a34a" strokeWidth={3} fillOpacity={1} fill="url(#colorSales)" activeDot={{ r: 6, fill: '#16a34a', stroke: '#fff', strokeWidth: 2 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Low stock alerts */}
          <div className="rounded-2xl border p-5 shadow-sm"
            style={{ background: 'var(--bg-card)', borderColor: 'var(--border)' }}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold" style={{ color: 'var(--text-primary)' }}>Low Stock Alerts</h3>
              <span className="text-xs px-2 py-1 rounded-full font-semibold"
                style={{ background: '#fef3c7', color: '#b45309' }}>{lowStockItems.length}</span>
            </div>
            {lowStockItems.length > 0 ? (
              <ul className="space-y-3">
                {lowStockItems.slice(0, 6).map(item => (
                  <li key={item.id} className="flex items-center justify-between py-1">
                    <div>
                      <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{item.name}</p>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{item.category}</p>
                    </div>
                    <span className="text-xs font-bold px-2.5 py-1 rounded-full"
                      style={{ background: '#fef3c7', color: '#b45309' }}>
                      {item.quantity} left
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="text-center py-10">
                <Package size={32} className="mx-auto mb-2" style={{ color: '#cbd5e1' }} />
                <p className="text-sm" style={{ color: 'var(--text-muted)' }}>All stock levels OK</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
