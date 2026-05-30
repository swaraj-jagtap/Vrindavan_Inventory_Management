'use client';

import { usePathname, useRouter } from 'next/navigation';
import { BarChart2, Package, ShoppingCart, Users, Wallet, TrendingDown, FileText, Settings, X, Menu, Globe } from 'lucide-react';
import { useApp } from '@/context/AppContext';

const navItems = [
  { name: 'Dashboard',    icon: BarChart2,    href: '/'          },
  { name: 'Inventory',    icon: Package,      href: '/inventory' },
  { name: 'Billing',      icon: ShoppingCart, href: '/billing'   },
  { name: 'Parties',      icon: Users,        href: '/parties'   },
  { name: 'Ledger',       icon: Wallet,       href: '/ledger'    },
  { name: 'Expenses',     icon: TrendingDown, href: '/expenses'  },
  { name: 'Reports',      icon: FileText,     href: '/reports'   },
  { name: 'Online Store', icon: Globe,        href: '/ecommerce' },
];

interface SidebarProps {
  mobileOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({ mobileOpen, onClose }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user } = useApp();

  const navigate = (href: string) => {
    router.push(href);
    onClose();
  };

  return (
    <>
      {/* ── Desktop sidebar ── */}
      <div className="no-print hidden lg:flex w-64 flex-shrink-0 flex-col justify-between py-6 px-3 border-r"
        style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border)' }}>
        <SidebarContent pathname={pathname} navigate={navigate} user={user} />
      </div>

      {/* ── Mobile drawer overlay ── */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          {/* Backdrop */}
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
          {/* Drawer */}
          <div className="relative w-72 flex flex-col justify-between py-6 px-3 shadow-2xl z-10"
            style={{ background: 'var(--bg-secondary)' }}>
            <div className="absolute top-4 right-4">
              <button onClick={onClose} className="p-2 rounded-xl hover:bg-slate-100 transition-all">
                <X size={20} style={{ color: 'var(--text-muted)' }} />
              </button>
            </div>
            <SidebarContent pathname={pathname} navigate={navigate} user={user} />
          </div>
        </div>
      )}

      {/* ── Mobile bottom nav bar ── */}
      <nav className="no-print lg:hidden fixed bottom-0 left-0 right-0 z-40 border-t flex items-center justify-around px-1 py-1"
        style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border)', paddingBottom: 'env(safe-area-inset-bottom)' }}>
        {navItems.slice(0, 5).map(item => {
          const isActive = pathname === item.href;
          return (
            <button key={item.name} onClick={() => navigate(item.href)}
              className="flex flex-col items-center gap-0.5 py-1.5 px-2 rounded-xl transition-all min-w-0 flex-1"
              style={{ color: isActive ? '#7c3aed' : 'var(--text-muted)' }}>
              <item.icon size={20} />
              <span className="text-[9px] font-semibold truncate w-full text-center">{item.name}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}

function SidebarContent({ pathname, navigate, user }: { pathname: string; navigate: (h: string) => void; user: any }) {
  const { setUser } = useApp();
  const router = useRouter();

  return (
    <div className="flex flex-col justify-between h-full">
      <div>
        {/* Logo */}
        <div className="flex items-center gap-3 px-3 mb-8">
          <div className="w-10 h-10 rounded-xl overflow-hidden flex items-center justify-center border bg-white shadow-sm"
            style={{ borderColor: 'var(--border)' }}>
            <img src="/logo.png" alt="Logo" className="w-full h-full object-contain p-1"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
                if (e.currentTarget.parentElement) {
                  e.currentTarget.parentElement.innerHTML = '<span class="text-violet-500 font-bold">VG</span>';
                }
              }} />
          </div>
          <div>
            <span className="text-lg font-extrabold tracking-tight gradient-text">Vrindavan</span>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Garden Center</p>
          </div>
        </div>

        <p className="px-4 text-[10px] font-bold uppercase tracking-widest mb-2" style={{ color: 'var(--text-muted)' }}>Menu</p>
        <nav className="space-y-0.5">
          {navItems.map(item => {
            const isActive = pathname === item.href;
            return (
              <button key={item.name} onClick={() => navigate(item.href)}
                className={`w-full flex items-center gap-3 py-2.5 px-4 rounded-xl transition-all text-left text-sm ${isActive ? 'nav-active' : 'hover:bg-slate-100'}`}
                style={{ color: isActive ? '#7c3aed' : 'var(--text-secondary)' }}>
                <item.icon size={18} />
                <span>{item.name}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom user */}
      <div>
        {user && (
          <div className="mb-3 px-3 py-3 rounded-xl border" style={{ background: 'var(--bg-primary)', borderColor: 'var(--border)' }}>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold text-white"
                style={{ background: 'linear-gradient(135deg, #7c3aed, #06b6d4)' }}>
                {user.name.charAt(0)}
              </div>
              <div>
                <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{user.name}</p>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{user.role}</p>
              </div>
            </div>
          </div>
        )}
        <button
          onClick={() => { setUser(null); router.push('/login'); }}
          className="w-full flex items-center gap-3 py-2.5 px-4 rounded-xl transition-all hover:bg-red-50 text-sm"
          style={{ color: '#ef4444' }}>
          <Settings size={18} />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );
}
