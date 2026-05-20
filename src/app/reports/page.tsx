'use client';
export const dynamic = 'force-dynamic';

import { useEffect, useState, useCallback } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Download, TrendingUp, TrendingDown, IndianRupee, FileText } from 'lucide-react';
import AppShell from '@/components/AppShell';
import { supabase } from '@/lib/supabase';
import { useApp } from '@/context/AppContext';

type ReportRow = { date: string; sales: number; expenses: number; profit: number };

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload?.length) {
    return (
      <div className="rounded-xl px-4 py-3 border text-sm shadow-lg" style={{ background: '#fff', borderColor: '#e2e8f0' }}>
        <p className="font-semibold mb-1 text-slate-500">{label}</p>
        {payload.map((p: any) => (
          <p key={p.name} style={{ color: p.color }}>
            {p.name}: ₹{Number(p.value).toLocaleString('en-IN')}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export default function ReportsPage() {
  const { showNotification } = useApp();
  const [period, setPeriod]       = useState<'week' | 'month' | 'year'>('month');
  const [rows, setRows]           = useState<ReportRow[]>([]);
  const [loading, setLoading]     = useState(true);
  const [totalSales, setTotalSales]     = useState(0);
  const [totalExpenses, setTotalExpenses] = useState(0);
  const [topProducts, setTopProducts]   = useState<{ name: string; qty: number; revenue: number }[]>([]);

  const fetchReport = useCallback(async () => {
    setLoading(true);
    try {
      const now = new Date();
      let startDate = new Date();
      if (period === 'week')  startDate.setDate(now.getDate() - 7);
      if (period === 'month') startDate.setMonth(now.getMonth() - 1);
      if (period === 'year')  startDate.setFullYear(now.getFullYear() - 1);

      const [{ data: salesData }, { data: expData }, { data: itemsData }] = await Promise.all([
        supabase.from('sales').select('total_amount, created_at').gte('created_at', startDate.toISOString()),
        supabase.from('expenses').select('amount, date').gte('date', startDate.toISOString()),
        supabase.from('sale_items').select('quantity, price, product_id, products(name)').gte('created_at', startDate.toISOString()),
      ]);

      // Group by date key
      const groupKey = (date: string) => {
        if (period === 'year') return date.substring(0, 7);
        return date.split('T')[0].slice(5);
      };

      const salesMap: Record<string, number> = {};
      (salesData || []).forEach(s => {
        const k = groupKey(s.created_at);
        salesMap[k] = (salesMap[k] || 0) + s.total_amount;
      });

      const expMap: Record<string, number> = {};
      (expData || []).forEach(e => {
        const k = groupKey(e.date);
        expMap[k] = (expMap[k] || 0) + e.amount;
      });

      const allKeys = [...new Set([...Object.keys(salesMap), ...Object.keys(expMap)])].sort();
      const reportRows: ReportRow[] = allKeys.map(date => ({
        date,
        sales: salesMap[date] || 0,
        expenses: expMap[date] || 0,
        profit: (salesMap[date] || 0) - (expMap[date] || 0),
      }));

      setRows(reportRows);
      setTotalSales((salesData || []).reduce((a, s) => a + s.total_amount, 0));
      setTotalExpenses((expData || []).reduce((a, e) => a + e.amount, 0));

      // Top products
      const productMap: Record<string, { name: string; qty: number; revenue: number }> = {};
      (itemsData || []).forEach((item: any) => {
        const name = item.products?.name || 'Unknown';
        if (!productMap[name]) productMap[name] = { name, qty: 0, revenue: 0 };
        productMap[name].qty     += item.quantity;
        productMap[name].revenue += item.quantity * item.price;
      });
      setTopProducts(Object.values(productMap).sort((a, b) => b.revenue - a.revenue).slice(0, 8));
    } catch { showNotification('Failed to load report', 'error'); }
    finally { setLoading(false); }
  }, [period, showNotification]);

  useEffect(() => { fetchReport(); }, [fetchReport]);

  const profit = totalSales - totalExpenses;
  const fmt = (v: number) => `₹${Math.abs(v).toLocaleString('en-IN', { minimumFractionDigits: 0 })}`;

  const exportCSV = () => {
    const header = ['Date', 'Sales (₹)', 'Expenses (₹)', 'Profit (₹)'];
    const csvRows = rows.map(r => [r.date, r.sales, r.expenses, r.profit].join(','));
    const csv = [header.join(','), ...csvRows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url;
    a.download = `vrindavan-report-${period}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  const periodLabels = { week: 'Last 7 Days', month: 'Last 30 Days', year: 'Last 12 Months' };

  return (
    <AppShell>
      <div className="p-4 sm:p-6 space-y-5">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold" style={{ color: '#0f172a' }}>Reports</h2>
            <p className="text-sm mt-0.5" style={{ color: '#94a3b8' }}>Sales, expenses & profit overview</p>
          </div>
          <div className="flex gap-2 items-center flex-wrap">
            {(['week', 'month', 'year'] as const).map(p => (
              <button key={p} onClick={() => setPeriod(p)}
                className="px-3 py-2 rounded-xl text-sm font-medium transition-all"
                style={{
                  background: period === p ? '#166534' : 'var(--bg-card)',
                  color: period === p ? '#fff' : 'var(--text-secondary)',
                  border: `1px solid ${period === p ? '#166534' : 'var(--border)'}`,
                }}>
                {p === 'week' ? '7 Days' : p === 'month' ? '30 Days' : '1 Year'}
              </button>
            ))}
            <button onClick={exportCSV}
              className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold text-white"
              style={{ background: 'linear-gradient(135deg,#166534,#22c55e)' }}>
              <Download size={15} /> CSV
            </button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          {[
            { label: 'Total Sales',    value: totalSales,    color: '#16a34a', icon: TrendingUp,   sub: periodLabels[period] },
            { label: 'Total Expenses', value: totalExpenses, color: '#ef4444', icon: TrendingDown, sub: periodLabels[period] },
            { label: profit >= 0 ? 'Net Profit' : 'Net Loss', value: profit, color: profit >= 0 ? '#16a34a' : '#ef4444', icon: IndianRupee, sub: periodLabels[period] },
          ].map(c => (
            <div key={c.label} className="rounded-2xl border p-5 shadow-sm" style={{ background: 'var(--bg-card)', borderColor: 'var(--border)' }}>
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: '#94a3b8' }}>{c.label}</p>
                  <p className="text-3xl font-extrabold" style={{ color: c.color }}>{fmt(c.value)}</p>
                  <p className="text-xs mt-1" style={{ color: '#94a3b8' }}>{c.sub}</p>
                </div>
                <div className="w-11 h-11 rounded-2xl flex items-center justify-center" style={{ background: c.color + '22' }}>
                  <c.icon size={20} style={{ color: c.color }} />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Chart */}
        <div className="rounded-2xl border p-5 shadow-sm" style={{ background: 'var(--bg-card)', borderColor: 'var(--border)' }}>
          <div className="flex justify-between items-center mb-5">
            <div>
              <h3 className="font-semibold" style={{ color: '#0f172a' }}>Sales vs Expenses</h3>
              <p className="text-xs mt-0.5" style={{ color: '#94a3b8' }}>{periodLabels[period]}</p>
            </div>
            <div className="flex gap-4 text-xs">
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full inline-block" style={{ background: '#16a34a' }} />Sales</span>
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full inline-block" style={{ background: '#ef4444' }} />Expenses</span>
            </div>
          </div>
          {loading ? (
            <div className="h-64 flex items-center justify-center text-sm" style={{ color: '#94a3b8' }}>Loading chart…</div>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={rows} margin={{ top: 10, right: 12, left: -20, bottom: 4 }}>
                <defs>
                  <linearGradient id="gSales" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#22c55e" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#22c55e" stopOpacity={0}   />
                  </linearGradient>
                  <linearGradient id="gExp" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#ef4444" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0}   />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="date" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} dy={10} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="sales"    name="Sales"    stroke="#16a34a" strokeWidth={2.5} fill="url(#gSales)" />
                <Area type="monotone" dataKey="expenses" name="Expenses" stroke="#ef4444" strokeWidth={2.5} fill="url(#gExp)"   />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Top Products */}
        <div className="rounded-2xl border shadow-sm" style={{ background: 'var(--bg-card)', borderColor: 'var(--border)' }}>
          <div className="px-5 py-4 border-b flex items-center gap-2" style={{ borderColor: 'var(--border)' }}>
            <FileText size={16} style={{ color: '#16a34a' }} />
            <h3 className="font-semibold" style={{ color: '#0f172a' }}>Top Selling Products</h3>
          </div>
          <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
            {topProducts.length === 0 ? (
              <p className="text-sm text-center py-8" style={{ color: '#94a3b8' }}>No sales data</p>
            ) : topProducts.map((p, i) => (
              <div key={p.name} className="flex items-center justify-between px-5 py-3.5">
                <div className="flex items-center gap-3">
                  <span className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white"
                    style={{ background: i < 3 ? '#166534' : '#94a3b8' }}>
                    {i + 1}
                  </span>
                  <div>
                    <p className="text-sm font-semibold" style={{ color: '#0f172a' }}>{p.name}</p>
                    <p className="text-xs" style={{ color: '#94a3b8' }}>{p.qty} units sold</p>
                  </div>
                </div>
                <span className="font-bold text-sm" style={{ color: '#16a34a' }}>₹{p.revenue.toLocaleString('en-IN')}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
