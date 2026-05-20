'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, X, Menu } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import Notification from '@/components/Notification';
import { supabase } from '@/lib/supabase';

export default function AppShell({ children }: { children: React.ReactNode }) {
  const { user, notification, clearNotification } = useApp();
  const router = useRouter();
  const [lowStockItems, setLowStockItems] = useState<{ name: string; quantity: number }[]>([]);
  const [alertDismissed, setAlertDismissed] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!user) router.replace('/login');
  }, [user, router]);

  useEffect(() => {
    if (!user) return;
    supabase.from('products').select('name, quantity').lte('quantity', 5).order('quantity')
      .then(({ data }) => setLowStockItems(data || []));
  }, [user]);

  if (!user) return null;

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: 'var(--bg-primary)' }}>
      <Notification message={notification.message} type={notification.type} onClose={clearNotification} />

      <Sidebar mobileOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <Header onMenuClick={() => setSidebarOpen(true)} />

        {/* Low Stock Alert Banner */}
        {lowStockItems.length > 0 && !alertDismissed && (
          <div className="flex items-center justify-between px-4 py-2 text-xs sm:text-sm font-medium flex-shrink-0"
            style={{ background: '#fef3c7', borderBottom: '1px solid #fcd34d', color: '#92400e' }}>
            <div className="flex items-center gap-2 min-w-0">
              <AlertTriangle size={15} className="flex-shrink-0" style={{ color: '#d97706' }} />
              <span className="truncate">
                <strong>Low Stock:</strong>{' '}
                {lowStockItems.slice(0, 2).map(i => `${i.name} (${i.quantity})`).join(', ')}
                {lowStockItems.length > 2 && ` +${lowStockItems.length - 2} more`}
              </span>
            </div>
            <button onClick={() => setAlertDismissed(true)} className="ml-2 p-1 rounded hover:bg-yellow-200 flex-shrink-0">
              <X size={13} />
            </button>
          </div>
        )}

        <main className="flex-1 overflow-x-hidden overflow-y-auto pb-28 lg:pb-0" style={{ background: 'var(--bg-primary)' }}>
          {children}
        </main>
      </div>
    </div>
  );
}
